// app/api/ai/hint/route.js
import { NextResponse } from "next/server";
import { dbService } from "@/lib/firebase-admin";
import { generateHints } from "@/lib/gemini";

export async function POST(req) {
  try {
    const { attemptId, questionId, requestedStep = 1 } = await req.json();

    if (!attemptId || !questionId) {
      return NextResponse.json({ error: "Attempt ID dan Question ID diperlukan." }, { status: 400 });
    }

    const question = await dbService.getDoc("questions", questionId);
    if (!question) {
      return NextResponse.json({ error: "Soal tidak ditemukan." }, { status: 404 });
    }

    // Ambil atau generate 5-step hints
    let hints = question.cached_hints;
    if (!hints || hints.length < 5) {
      hints = await generateHints(question);
      // Cache ke database soal
      await dbService.updateDoc("questions", questionId, { cached_hints: hints });
    }

    // Filter petunjuk hingga langkah yang diminta (normalkan nama step 5 -> solusi_lengkap)
    const safeHints = hints
      .filter(h => h.step <= requestedStep)
      .map(h => ({
        step: h.step,
        name: h.step === 5 && h.name === "penjelasan" ? "solusi_lengkap" : h.name,
        content: h.content,
        source: h.source || "ai",
      }));

    // Catat log penggunaan hint
    await dbService.addDoc("hint_logs", {
      attempt_id: attemptId,
      question_id: questionId,
      step: requestedStep,
      trigger: "manual_request",
      created_at: new Date().toISOString(),
    });

    // Update counter hint pada attempt
    const attempt = await dbService.getDoc("attempts", attemptId);
    if (attempt) {
      await dbService.updateDoc("attempts", attemptId, {
        total_hints_used: (attempt.total_hints_used || 0) + 1,
      });
    }

    return NextResponse.json({
      success: true,
      hints: safeHints,
      currentStep: requestedStep,
      maxSteps: 5,
    });
  } catch (error) {
    console.error("AI Hint API error:", error);
    return NextResponse.json({ error: "Gagal memproses petunjuk AI." }, { status: 500 });
  }
}
