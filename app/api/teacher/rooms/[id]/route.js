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

    const allAttempts = await dbService.findWhere("attempts", "room_id", id);
    const allQuestions = await dbService.getCollection("questions");
    const poolCount = room.question_ids?.length || allQuestions.length;

    return NextResponse.json({
      room: {
        ...room,
        pool_count: poolCount,
        total_participants: allAttempts.length,
      },
      attempts: allAttempts.sort((a, b) => new Date(b.started_at) - new Date(a.started_at)),
      serverTime: new Date().toLocaleTimeString("id-ID"),
    });
  } catch (err) {
    console.error("Fetch room detail error:", err);
    return NextResponse.json({ error: "Gagal memuat detail room" }, { status: 500 });
  }
}
