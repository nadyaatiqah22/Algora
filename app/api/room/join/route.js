// app/api/room/join/route.js
import { NextResponse } from "next/server";
import { dbService } from "@/lib/firebase-admin";
import { selectNextQuestion } from "@/lib/adaptive";
import { createPRNG, randomizeQuestionOptions } from "@/lib/randomizer";

export async function POST(req) {
  try {
    const { roomCode, studentName, studentAbsent, className } = await req.json();

    // 1. Validasi Ketat Kelengkapan Identitas Siswa
    if (!roomCode?.trim()) {
      return NextResponse.json({ error: "Kode Room wajib diisi." }, { status: 400 });
    }
    if (!studentName?.trim()) {
      return NextResponse.json({ error: "Nama Lengkap Siswa wajib diisi." }, { status: 400 });
    }
    if (!className?.trim()) {
      return NextResponse.json({ error: "Kelas wajib dipilih." }, { status: 400 });
    }
    if (!studentAbsent || String(studentAbsent).trim() === "") {
      return NextResponse.json({ error: "Nomor Absen wajib diisi lengkap." }, { status: 400 });
    }

    const rooms = await dbService.getCollection("rooms");
    const room = rooms.find(r => r.code?.toUpperCase() === roomCode.trim().toUpperCase());

    if (!room) {
      return NextResponse.json({ error: "Room dengan kode tersebut tidak ditemukan" }, { status: 404 });
    }

    if (room.status !== "open" && room.status !== "Open") {
      return NextResponse.json({ error: "Room Latihan belum dibuka/ telah ditutup" }, { status: 403 });
    }

    const cleanedName = studentName.trim();
    const cleanedAbsent = String(studentAbsent).trim();
    const cleanedClass = className.trim();

    // 2. Cek riwayat peserta di room ini
    const allAttempts = await dbService.findWhere("attempts", "room_id", room.id);

    // Cek apakah nomor absen ini di kelas yang sama sudah digunakan oleh peserta di room ini
    const absentUsed = allAttempts.find((att) => {
      const matchClass = att.class_name?.toLowerCase().trim() === cleanedClass.toLowerCase();
      const matchAbsent = String(att.student_absent).trim() === cleanedAbsent;
      return matchClass && matchAbsent;
    });

    if (absentUsed) {
      const isSameStudent = absentUsed.student_name?.toLowerCase().trim() === cleanedName.toLowerCase();

      // JIKA NAMA BEDA: Berarti orang lain mencoba menggunakan no absen yang sama!
      if (!isSameStudent) {
        return NextResponse.json({
          error: `Nomor absen ${cleanedAbsent} di kelas ${cleanedClass} telah digunakan peserta lain (${absentUsed.student_name}).`,
        }, { status: 400 });
      }

      // JIKA NAMA SAMA PERSIS: Berarti pemilik sah yang tidak sengaja keluar -> Kembalikan ke sesinya!
      // Skenario A: Sudah selesai -> Kembalikan ke halaman hasil
      if (absentUsed.status !== "in_progress") {
        const res = NextResponse.json({
          success: true,
          resumed: true,
          status: absentUsed.status,
          redirectUrl: `/result/${absentUsed.id}`,
          message: "Kamu telah menyelesaikan latihan ini sebelumnya. Mengarahkan kembali ke lembar hasil...",
        });
        res.cookies.set("ct_attempt", absentUsed.id, {
          path: "/",
          maxAge: 60 * (room.duration_minutes || 45),
          httpOnly: false,
        });
        return res;
      }

      // Skenario B: Masih berlangsung -> Kembalikan ke pengerjaan berjalan
      const res = NextResponse.json({
        success: true,
        resumed: true,
        status: "in_progress",
        redirectUrl: `/play/${absentUsed.id}`,
        message: "Sesi pengerjaan sebelumnya ditemukan. Melanjutkan lembar pengerjaan...",
      });
      res.cookies.set("ct_attempt", absentUsed.id, {
        path: "/",
        maxAge: 60 * (room.duration_minutes || 45),
        httpOnly: false,
      });
      return res;
    }

    // 3. Jika Siswa Baru di Room ini: Buat Data Baru
    const allQuestions = await dbService.getCollection("questions");
    const roomQuestions = allQuestions.filter(q => {
      if (Array.isArray(room.question_ids) && room.question_ids.length > 0) {
        return room.question_ids.includes(q.id);
      }
      return q.is_active;
    });

    if (roomQuestions.length === 0) {
      return NextResponse.json({ error: "Room belum memiliki bank soal aktif." }, { status: 400 });
    }

    const existingStudents = await dbService.getCollection("students");
    const matchedStd = existingStudents.find(
      s => s.name?.toLowerCase() === cleanedName.toLowerCase() && s.class_name === cleanedClass
    );
    let studentId = matchedStd ? matchedStd.id : null;
    if (!studentId) {
      studentId = `std_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      await dbService.setDoc("students", studentId, {
        id: studentId,
        name: cleanedName,
        absent_number: cleanedAbsent,
        class_name: cleanedClass,
        created_at: new Date().toISOString(),
      });
    }

    // Buat attempt baru dengan seed pengacakan deterministik unik per attempt
    const attemptId = `att_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const seed = `seed_${attemptId}_${studentId}_${Date.now()}`;
    const rng = createPRNG(seed);

    const attempt = {
      id: attemptId,
      student_id: studentId,
      room_id: room.id,
      room_title: room.title,
      student_name: cleanedName,
      student_absent: cleanedAbsent,
      class_name: cleanedClass,
      status: "in_progress",
      started_at: new Date().toISOString(),
      duration_minutes: room.duration_minutes || 45,
      total_score: 0,
      total_hints_used: 0,
      current_question_index: 1,
      total_questions: room.question_count || 8,
      allow_back: Boolean(room.allow_back),
      seed: seed,
    };
    await dbService.setDoc("attempts", attemptId, attempt);

    // Pilih soal pertama berdasarkan klasifikasi aspek Berpikir Komputasional
    const { question: rawFirstQ, reason, adaptationMeta } = selectNextQuestion({
      room,
      availableQuestions: roomQuestions,
      previousAttemptQuestions: [],
      hintLogs: [],
      rng,
    });

    // Acak urutan opsi MCQ & urutan item ordering khusus siswa ini
    const randomizedFirstQ = randomizeQuestionOptions(rawFirstQ, rng);

    const aqId = `aq_${Date.now()}_1`;
    const attemptQuestion = {
      id: aqId,
      attempt_id: attemptId,
      question_id: randomizedFirstQ.id,
      position: 1,
      question_snapshot: {
        id: randomizedFirstQ.id,
        title: randomizedFirstQ.title,
        body: randomizedFirstQ.body,
        type: randomizedFirstQ.type,
        options: randomizedFirstQ.options,
        aspect: randomizedFirstQ.aspect,
        answer_key: randomizedFirstQ.answer_key, // Snapshot kunci jawaban terisolasi
      },
      aspect: randomizedFirstQ.aspect,
      points: randomizedFirstQ.points || 10,
      selection_reason: reason,
      adaptation_meta: adaptationMeta || null,
      submission_attempts: 0,
      had_error_before_retry: false,
      hints_opened: 0,
      is_answered: false,
    };
    await dbService.setDoc("attempt_questions", aqId, attemptQuestion);

    const res = NextResponse.json({
      success: true,
      attemptId,
      redirectUrl: `/play/${attemptId}`,
      message: "Berhasil bergabung ke room latihan.",
    });

    res.cookies.set("ct_attempt", attemptId, {
      path: "/",
      maxAge: 60 * (room.duration_minutes || 45),
      httpOnly: false,
    });

    return res;
  } catch (error) {
    console.error("Join room error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan internal server." }, { status: 500 });
  }
}
