// app/api/teacher/rooms/[id]/route.js
import { NextResponse } from "next/server";
import { dbService } from "@/lib/firebase-admin";

export async function GET(req, { params }) {
  try {
    const { id } = await params;
    const room = await dbService.getDoc("rooms", id);
    if (!room) {
      return NextResponse.json({ error: "Room tidak ditemukan" }, { status: 404 });
    }

    const [allAttempts, allQuestions, allAttemptQuestions] = await Promise.all([
      dbService.findWhere("attempts", "room_id", id),
      dbService.getCollection("questions"),
      dbService.getCollection("attempt_questions"),
    ]);
    const poolCount = room.question_ids?.length || allQuestions.length;

    const enrichedAttempts = allAttempts
      .map((att) => {
        const aqs = allAttemptQuestions.filter((aq) => aq.attempt_id === att.id);
        const answeredCount = aqs.filter((aq) => aq.is_answered === true).length;
        const targetQuestions = Number(
          room.question_count || att.total_questions || aqs.length || 0
        );
        return {
          ...att,
          answered_count: answeredCount,
          target_questions: targetQuestions,
        };
      })
      .sort((a, b) => new Date(b.started_at) - new Date(a.started_at));

    return NextResponse.json({
      room: {
        ...room,
        pool_count: poolCount,
        total_participants: allAttempts.length,
      },
      attempts: enrichedAttempts,
      serverTime: new Date().toLocaleTimeString("id-ID"),
    });
  } catch (err) {
    console.error("Fetch room detail error:", err);
    return NextResponse.json({ error: "Gagal memuat detail room" }, { status: 500 });
  }
}
