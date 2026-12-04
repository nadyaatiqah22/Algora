// app/api/teacher/data/route.js
import { NextResponse } from "next/server";
import { dbService } from "@/lib/firebase-admin";

export async function GET() {
  try {
    const [rooms, questions, attempts, classes, attemptQuestions, hintLogs] =
      await Promise.all([
        dbService.getCollection("rooms"),
        dbService.getCollection("questions"),
        dbService.getCollection("attempts"),
        dbService.getCollection("classes"),
        dbService.getCollection("attempt_questions"),
        dbService.getCollection("hint_logs"),
      ]);

    return NextResponse.json({
      rooms,
      questions,
      attempts,
      classes,
      attemptQuestions,
      hintLogs,
    });
  } catch (err) {
    return NextResponse.json({ error: "Gagal memuat data guru" }, { status: 500 });
  }
}
