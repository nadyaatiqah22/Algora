// app/api/teacher/students/route.js
import { NextResponse } from "next/server";
import { dbService } from "@/lib/firebase-admin";

// GET: Ambil daftar seluruh peserta didik yang pernah mengerjakan room asesmen
// beserta agregasi riwayat attempts, total room diikuti, skor rata-rata, skor tertinggi, dan detail riwayat
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const classFilter = searchParams.get("classId");

    const [allAttempts, allStudents, allClasses, allRooms] = await Promise.all([
      dbService.getCollection("attempts"),
      dbService.getCollection("students"),
      dbService.getCollection("classes"),
      dbService.getCollection("rooms"),
    ]);

    // Peta nama room untuk referensi cepat
    const roomMap = {};
    for (const r of allRooms) {
      roomMap[r.id] = r.title || r.code || "Room Latihan";
    }

    // Kelompokkan riwayat pengerjaan (attempts) berdasarkan identitas unik siswa
    // Kunci unik: student_name + class_name + student_absent
    const studentAggregates = {};

    // 1. Inisialisasi dari seluruh attempts yang ada
    for (const att of allAttempts) {
      const cleanName = att.student_name?.trim();
      const cleanClass = att.class_name?.trim() || "-";
      const cleanAbsent = String(att.student_absent ?? att.absent_number ?? "-").trim() || "-";
      if (!cleanName) continue;

      const key = `${cleanName.toLowerCase()}___${cleanClass.toLowerCase()}___${cleanAbsent.toLowerCase()}`;

      if (!studentAggregates[key]) {
        studentAggregates[key] = {
          id: att.student_id || `std_${key}`,
          student_name: cleanName,
          class_name: cleanClass,
          student_absent: att.student_absent || "-",
          attempts: [],
          total_attempts: 0,
          completed_attempts: 0,
          highest_score: 0,
          total_score_sum: 0,
          average_score: 0,
          last_activity: att.started_at || att.completed_at || null,
          aspect_scores: {
            decomposition: 0,
            pattern_recognition: 0,
            abstraction: 0,
            algorithmic: 0,
          },
        };
      }

      const agg = studentAggregates[key];
      const roomTitle = att.room_title || roomMap[att.room_id] || "Room Latihan";

      agg.attempts.push({
        attempt_id: att.id,
        room_id: att.room_id,
        room_title: roomTitle,
        status: att.status,
        total_score: att.total_score || 0,
        hints_used: att.total_hints_used || 0,
        hint_behavior: att.hint_behavior || "Mandiri",
        started_at: att.started_at,
        completed_at: att.completed_at,
        aspect_scores: att.aspect_scores || {},
        adaptive_profile: att.adaptive_profile || null,
        ai_analysis: att.ai_analysis || null,
      });

      agg.total_attempts += 1;
      if (att.status === "completed" || att.total_score !== undefined) {
        agg.completed_attempts += 1;
        agg.total_score_sum += att.total_score || 0;
        if ((att.total_score || 0) > agg.highest_score) {
          agg.highest_score = att.total_score || 0;
        }
      }

      // Update aktivitas terakhir
      const curDate = new Date(att.completed_at || att.started_at || 0).getTime();
      const prevDate = new Date(agg.last_activity || 0).getTime();
      if (curDate > prevDate) {
        agg.last_activity = att.completed_at || att.started_at;
      }
    }

    // 2. Gabungkan juga data siswa master (jika ada yang terdaftar di students collection tapi belum pernah attempt)
    for (const std of allStudents) {
      const cleanName = std.name?.trim();
      const cleanClass = std.class_name?.trim() || "-";
      const cleanAbsent = String(std.absent_number ?? std.student_absent ?? "-").trim() || "-";
      if (!cleanName) continue;

      const key = `${cleanName.toLowerCase()}___${cleanClass.toLowerCase()}___${cleanAbsent.toLowerCase()}`;
      if (!studentAggregates[key]) {
        studentAggregates[key] = {
          id: std.id,
          student_name: cleanName,
          class_name: cleanClass,
          student_absent: std.absent_number || "-",
          attempts: [],
          total_attempts: 0,
          completed_attempts: 0,
          highest_score: 0,
          total_score_sum: 0,
          average_score: 0,
          last_activity: std.created_at || null,
          aspect_scores: {
            decomposition: 0,
            pattern_recognition: 0,
            abstraction: 0,
            algorithmic: 0,
          },
        };
      } else {
        if (std.absent_number && studentAggregates[key].student_absent === "-") {
          studentAggregates[key].student_absent = std.absent_number;
        }
      }
    }

    // Hitung rata-rata skor per siswa & rata-rata 4 aspek CT
    const resultList = Object.values(studentAggregates).map(s => {
      const avg = s.completed_attempts > 0 ? Math.round(s.total_score_sum / s.completed_attempts) : 0;

      const aspectTotals = { decomposition: 0, pattern_recognition: 0, abstraction: 0, algorithmic: 0 };
      const aspectCounts = { decomposition: 0, pattern_recognition: 0, abstraction: 0, algorithmic: 0 };

      for (const att of s.attempts) {
        if (att.aspect_scores) {
          for (const [k, v] of Object.entries(att.aspect_scores)) {
            const val = typeof v === "number" ? v : v?.percentage;
            if (aspectTotals[k] !== undefined && typeof val === "number") {
              aspectTotals[k] += val;
              aspectCounts[k] += 1;
            }
          }
        }
      }

      const aspectAverages = {
        decomposition: aspectCounts.decomposition > 0 ? Math.round(aspectTotals.decomposition / aspectCounts.decomposition) : 0,
        pattern_recognition: aspectCounts.pattern_recognition > 0 ? Math.round(aspectTotals.pattern_recognition / aspectCounts.pattern_recognition) : 0,
        abstraction: aspectCounts.abstraction > 0 ? Math.round(aspectTotals.abstraction / aspectCounts.abstraction) : 0,
        algorithmic: aspectCounts.algorithmic > 0 ? Math.round(aspectTotals.algorithmic / aspectCounts.algorithmic) : 0,
      };

      s.attempts.sort((a, b) => new Date(b.started_at || 0) - new Date(a.started_at || 0));
      const latestAdaptive = s.attempts.find(a => a.adaptive_profile)?.adaptive_profile || null;

      return {
        ...s,
        average_score: avg,
        aspect_scores: aspectAverages,
        weak_aspects: latestAdaptive?.weakAspects || [],
        progression_label: latestAdaptive?.progressionLabel || null,
        scaffolding_recoveries: latestAdaptive?.scaffoldingRecoveryCount || 0,
      };
    });

    let filtered = resultList;
    if (classFilter && classFilter !== "all") {
      filtered = filtered.filter(s => s.class_name?.toLowerCase() === classFilter.toLowerCase());
    }

    filtered.sort((a, b) => new Date(b.last_activity || 0) - new Date(a.last_activity || 0));

    return NextResponse.json({
      students: filtered,
      total_students: filtered.length,
      classes: allClasses,
    });
  } catch (err) {
    console.error("GET students history error:", err);
    return NextResponse.json({ error: "Gagal memuat riwayat peserta didik" }, { status: 500 });
  }
}

// DELETE: Hapus data siswa secara menyeluruh (seluruh riwayat attempt & soal yang pernah dikerjakan siswa ini)
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const studentName = searchParams.get("name");
    const className = searchParams.get("class");

    if (!studentName?.trim()) {
      return NextResponse.json({ error: "Nama siswa diperlukan untuk penghapusan." }, { status: 400 });
    }

    const cleanName = studentName.trim().toLowerCase();
    const cleanClass = className?.trim().toLowerCase();

    // 1. Cari seluruh attempts milik siswa ini
    const allAttempts = await dbService.getCollection("attempts");
    const targetAttempts = allAttempts.filter(att => {
      const matchName = att.student_name?.trim().toLowerCase() === cleanName;
      const matchClass = cleanClass ? att.class_name?.trim().toLowerCase() === cleanClass : true;
      return matchName && matchClass;
    });

    // 2. Hapus dokumen attempt_questions, hint_logs, dan attempts terkait
    for (const att of targetAttempts) {
      const aqs = await dbService.findWhere("attempt_questions", "attempt_id", att.id);
      for (const aq of aqs) {
        await dbService.deleteDoc("attempt_questions", aq.id);
      }

      const hls = await dbService.findWhere("hint_logs", "attempt_id", att.id);
      for (const hl of hls) {
        await dbService.deleteDoc("hint_logs", hl.id);
      }

      await dbService.deleteDoc("attempts", att.id);
    }

    // 3. Hapus juga jika ada di master data students
    const allStudents = await dbService.getCollection("students");
    const matchedStudents = allStudents.filter(std => {
      const matchName = std.name?.trim().toLowerCase() === cleanName;
      const matchClass = cleanClass ? std.class_name?.trim().toLowerCase() === cleanClass : true;
      return matchName && matchClass;
    });

    for (const std of matchedStudents) {
      await dbService.deleteDoc("students", std.id);
    }

    return NextResponse.json({
      success: true,
      message: `Seluruh riwayat pengerjaan siswa ${studentName} berhasil dihapus.`,
      deleted_attempts: targetAttempts.length,
    });
  } catch (err) {
    console.error("DELETE student error:", err);
    return NextResponse.json({ error: "Gagal menghapus data siswa." }, { status: 500 });
  }
}
