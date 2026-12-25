// app/api/teacher/rooms/route.js
import { NextResponse } from "next/server";
import { dbService, syncRealtimeState } from "@/lib/firebase-admin";

export async function GET() {
  const rooms = await dbService.getCollection("rooms");
  const attempts = await dbService.getCollection("attempts");

  const enriched = rooms.map(r => ({
    ...r,
    attempt_count: attempts.filter(a => a.room_id === r.id).length,
    completed_count: attempts.filter(a => a.room_id === r.id && a.status === "completed").length,
  }));
  return NextResponse.json({ rooms: enriched });
}

export async function POST(req) {
  try {
    const data = await req.json();
    if (!data.title?.trim()) {
      return NextResponse.json({ error: "Judul room wajib diisi" }, { status: 400 });
    }

    const code = (data.code?.trim() || Math.random().toString(36).substring(2, 8)).toUpperCase();
    const id = data.id || `room_${Date.now()}`;

    const allQuestions = await dbService.getCollection("questions");
    const questionIds = data.question_ids && data.question_ids.length > 0
      ? data.question_ids
      : allQuestions.map(q => q.id);

    const room = {
      id,
      code,
      title: data.title.trim(),
      status: data.status || "open", // draft | open | closed
      question_count: Number(data.question_count) || 8,
      duration_minutes: Number(data.duration_minutes) || 45,
      hints_enabled: data.hints_enabled !== false,
      max_hints_per_question: Number(data.max_hints_per_question) || 5,
      adaptive_enabled: data.adaptive_enabled !== false,
      allow_back: Boolean(data.allow_back),
      question_ids: questionIds,
      created_at: new Date().toISOString(),
    };

    await dbService.setDoc("rooms", id, room);
    return NextResponse.json({ success: true, room });
  } catch (err) {
    return NextResponse.json({ error: "Gagal membuat room" }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const { id, status } = await req.json();
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
    await dbService.updateDoc("rooms", id, { status });
    await syncRealtimeState(`rooms/${id}`, { status, live_tick: Date.now() });
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: "Gagal mengubah status room" }, { status: 500 });
  }
}

export async function DELETE(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  await dbService.deleteDoc("rooms", id);
  return NextResponse.json({ success: true });
}
