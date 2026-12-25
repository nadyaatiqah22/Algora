// app/api/teacher/attempts/[id]/route.js
import { NextResponse } from "next/server";
import { dbService, syncRealtimeState } from "@/lib/firebase-admin";
import { analyzeStudentPattern } from "@/lib/adaptive";

export async function GET(req, { params }) {
  try {
    const { id } = await params;
    const attempt = await dbService.getDoc("attempts", id);
    if (!attempt) {
      return NextResponse.json({ error: "Sesi attempt siswa tidak ditemukan" }, { status: 404 });
    }

    const room = await dbService.getDoc("rooms", attempt.room_id);
    const attemptQuestions = await dbService.findWhere("attempt_questions", "attempt_id", id);
    const hintLogs = await dbService.findWhere("hint_logs", "attempt_id", id);
    const sortedAqs = attemptQuestions.sort((a, b) => (a.position || 0) - (b.position || 0));

    const adaptiveProfile =
      attempt.adaptive_profile ||
      analyzeStudentPattern({
        previousAttemptQuestions: sortedAqs,
        hintLogs,
      });

    return NextResponse.json({
      attempt,
      room,
      attemptQuestions: sortedAqs,
      hintLogs,
      adaptiveProfile,
    });
  } catch (err) {
    console.error("Fetch attempt detail error:", err);
    return NextResponse.json({ error: "Gagal memuat rincian attempt" }, { status: 500 });
  }
}

// PATCH: Jeda (pause) atau lanjutkan (resume) sesi pengerjaan siswa
export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    const { action } = await req.json();
    const attempt = await dbService.getDoc("attempts", id);
    if (!attempt) {
      return NextResponse.json({ error: "Sesi attempt tidak ditemukan" }, { status: 404 });
    }
    if (attempt.status !== "in_progress") {
      return NextResponse.json({ error: "Sesi sudah selesai, tidak dapat dijeda" }, { status: 400 });
    }

    const now = Date.now();
    if (action === "pause") {
      if (!attempt.is_paused) {
        await dbService.updateDoc("attempts", id, {
          is_paused: true,
          paused_at: new Date(now).toISOString(),
        });
      }
      await syncRealtimeState(`attempts/${id}`, { is_paused: true, pause_reason: "teacher" });
      await syncRealtimeState(`rooms/${attempt.room_id}`, { live_tick: now });
      return NextResponse.json({ success: true, is_paused: true });
    }

    if (action === "resume") {
      let totalPausedMs = Number(attempt.total_paused_ms || 0);
      if (attempt.is_paused && attempt.paused_at) {
        totalPausedMs += Math.max(0, now - new Date(attempt.paused_at).getTime());
      }
      await dbService.updateDoc("attempts", id, {
        is_paused: false,
        paused_at: null,
        pause_reason: null,
        total_paused_ms: totalPausedMs,
      });
      await syncRealtimeState(`attempts/${id}`, { is_paused: false, pause_reason: null });
      await syncRealtimeState(`rooms/${attempt.room_id}`, { live_tick: now });
      return NextResponse.json({ success: true, is_paused: false, total_paused_ms: totalPausedMs });
    }

    return NextResponse.json({ error: "Aksi tidak valid" }, { status: 400 });
  } catch (err) {
    console.error("Pause/resume attempt error:", err);
    return NextResponse.json({ error: "Gagal mengubah status jeda siswa" }, { status: 500 });
  }
}

// DELETE: Hapus spesifik sesi attempt siswa dari room ini
export async function DELETE(req, { params }) {
  try {
    const { id } = await params;
    const attempt = await dbService.getDoc("attempts", id);
    if (!attempt) {
      return NextResponse.json({ error: "Sesi attempt tidak ditemukan" }, { status: 404 });
    }

    // Hapus data anak: attempt_questions & hint_logs
    const aqs = await dbService.findWhere("attempt_questions", "attempt_id", id);
    for (const aq of aqs) {
      await dbService.deleteDoc("attempt_questions", aq.id);
    }

    const hls = await dbService.findWhere("hint_logs", "attempt_id", id);
    for (const hl of hls) {
      await dbService.deleteDoc("hint_logs", hl.id);
    }

    // Hapus dokumen attempt
    await dbService.deleteDoc("attempts", id);

    return NextResponse.json({
      success: true,
      message: `Sesi pengerjaan siswa ${attempt.student_name} berhasil dihapus dari room.`,
    });
  } catch (err) {
    console.error("DELETE attempt error:", err);
    return NextResponse.json({ error: "Gagal menghapus sesi pengerjaan siswa" }, { status: 500 });
  }
}
