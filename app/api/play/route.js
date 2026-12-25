// app/api/play/route.js
import { NextResponse } from "next/server";
import { dbService, syncRealtimeState } from "@/lib/firebase-admin";
import {
  checkAnswer,
  calculateQuestionScore,
  calculateAspectScores,
  categorizeHintBehavior,
} from "@/lib/scoring";
import { selectNextQuestion, analyzeStudentPattern } from "@/lib/adaptive";
import { generateAttemptAnalysis, generateHints } from "@/lib/gemini";
import { createPRNG, randomizeQuestionOptions } from "@/lib/randomizer";

function normalizeHintList(rawHints = [], maxStep = 5) {
  return (rawHints || [])
    .filter((h) => h.step <= maxStep)
    .map((h) => ({
      step: h.step,
      name: h.step === 5 && h.name === "penjelasan" ? "solusi_lengkap" : h.name,
      content: h.content,
      source: h.source || "ai",
    }));
}

async function finalizeAttempt({ attempt, allAqs, hintLogs, statusOverride = "completed" }) {
  const answeredAqs = allAqs.filter((aq) => aq.is_answered);
  const scoringPool = answeredAqs.length > 0 ? answeredAqs : allAqs;
  const totalScoreSum = scoringPool.reduce((acc, curr) => acc + (curr.final_score || 0), 0);
  const maxScorePossible = scoringPool.reduce((acc, curr) => acc + (curr.points || 10), 0);
  const finalPercentage =
    maxScorePossible > 0 ? Math.round((totalScoreSum / maxScorePossible) * 100) : 0;

  const totalHints = attempt.total_hints_used || 0;
  const hintBehavior = categorizeHintBehavior(totalHints, scoringPool.length);
  const aspectScores = calculateAspectScores(answeredAqs);
  const adaptiveProfile = analyzeStudentPattern({
    previousAttemptQuestions: allAqs,
    hintLogs,
  });

  await dbService.updateDoc("attempts", attempt.id, {
    status: statusOverride,
    total_score: finalPercentage,
    completed_at: new Date().toISOString(),
    hint_behavior: hintBehavior,
    aspect_scores: aspectScores,
    adaptive_profile: adaptiveProfile,
  });

  return {
    finalPercentage,
    hintBehavior,
    aspectScores,
    adaptiveProfile,
  };
}

// GET: Ambil status pengerjaan siswa, soal aktif, & riwayat hint aktif
export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const attemptId = searchParams.get("attemptId");

  if (!attemptId) {
    return NextResponse.json({ error: "Attempt ID required" }, { status: 400 });
  }

  const attempt = await dbService.getDoc("attempts", attemptId);
  if (!attempt) {
    return NextResponse.json({ error: "Attempt tidak ditemukan" }, { status: 404 });
  }

  // Cek apakah room ditutup oleh guru saat siswa masih mengerjakan
  const room = await dbService.getDoc("rooms", attempt.room_id);
  const isRoomClosed = room && room.status !== "open" && room.status !== "Open";

  // Cek apakah waktu pengerjaan habis (memperhitungkan waktu jeda)
  const currentPauseMs =
    attempt.is_paused && attempt.paused_at
      ? Math.max(0, Date.now() - new Date(attempt.paused_at).getTime())
      : 0;
  const effectiveElapsedMs = attempt.started_at
    ? Math.max(
        0,
        Date.now() -
          new Date(attempt.started_at).getTime() -
          Number(attempt.total_paused_ms || 0) -
          currentPauseMs
      )
    : 0;
  const effectiveElapsedSeconds = Math.floor(effectiveElapsedMs / 1000);
  const remainingSeconds = attempt.duration_minutes
    ? Math.max(0, attempt.duration_minutes * 60 - effectiveElapsedSeconds)
    : null;

  let isTimeExpired = false;
  if (!attempt.is_paused && attempt.duration_minutes && attempt.started_at) {
    if (effectiveElapsedSeconds >= attempt.duration_minutes * 60) {
      isTimeExpired = true;
    }
  }

  const [allAqs, hintLogs] = await Promise.all([
    dbService.findWhere("attempt_questions", "attempt_id", attemptId),
    dbService.findWhere("hint_logs", "attempt_id", attemptId),
  ]);

  const sortedAqs = [...allAqs].sort((a, b) => (a.position || 0) - (b.position || 0));
  const activeAq = sortedAqs.find((aq) => !aq.is_answered);

  // Jika room ditutup guru ATAU waktu habis, otomatis finalisasi dengan penilaian terakhir
  if ((isRoomClosed || isTimeExpired) && attempt.status === "in_progress") {
    const status = isTimeExpired ? "expired" : "closed_by_teacher";
    const { finalPercentage, hintBehavior, aspectScores, adaptiveProfile } =
      await finalizeAttempt({
        attempt,
        allAqs: sortedAqs,
        hintLogs,
        statusOverride: status,
      });

    const aiAnalysis = await generateAttemptAnalysis({
      studentName: attempt.student_name,
      totalScore: finalPercentage,
      aspectScores,
      hintBehavior,
      adaptiveSummary: adaptiveProfile,
    });

    await dbService.updateDoc("attempts", attemptId, {
      ai_analysis: aiAnalysis,
    });

    return NextResponse.json({
      attempt: {
        ...attempt,
        status,
        total_score: finalPercentage,
        adaptive_profile: adaptiveProfile,
        ai_analysis: aiAnalysis,
      },
      activeQuestion: null,
      isCompleted: true,
      reason: isTimeExpired
        ? "Waktu pengerjaan telah habis."
        : "Room latihan telah ditutup oleh guru.",
    });
  }

  // Ambil petunjuk yang sudah terbuka untuk soal aktif agar sinkron meski halaman di-reload
  let activeHints = [];
  let maxOpenedStep = activeAq?.hints_opened || 0;
  let qDoc = null;
  if (activeAq) {
    const qLogs = hintLogs.filter((l) => l.question_id === activeAq.question_id);
    if (qLogs.length > 0) {
      maxOpenedStep = Math.max(maxOpenedStep, ...qLogs.map((l) => Number(l.step || 0)));
    }
    if (maxOpenedStep > 0 || !activeAq.question_snapshot?.images?.length) {
      qDoc = await dbService.getDoc("questions", activeAq.question_id);
      if (maxOpenedStep > 0 && qDoc?.cached_hints) {
        activeHints = normalizeHintList(qDoc.cached_hints, maxOpenedStep);
      }
    }
  }

  return NextResponse.json({
    isPaused: Boolean(attempt.is_paused),
    pauseReason: attempt.pause_reason || null,
    tabLeaveCount: Number(attempt.tab_leave_count || 0),
    remainingSeconds,
    attempt: {
      ...attempt,
      hints_enabled: room ? room.hints_enabled !== false : true,
      max_hints_per_question: room?.max_hints_per_question || attempt.max_hints_per_question || 5,
    },
    activeQuestion: activeAq
      ? {
          aqId: activeAq.id,
          position: activeAq.position,
          title: activeAq.question_snapshot.title,
          body: activeAq.question_snapshot.body,
          type: activeAq.question_snapshot.type,
          options: activeAq.question_snapshot.options,
          images: activeAq.question_snapshot?.images?.length
            ? activeAq.question_snapshot.images
            : qDoc?.images || [],
          aspect: activeAq.aspect,
          hintsOpened: maxOpenedStep,
          activeHints,
          needsRetry: Boolean(activeAq.had_error_before_retry && !activeAq.is_answered),
          submissionAttempts: activeAq.submission_attempts || 0,
          selectionReason: activeAq.selection_reason,
          questionId: activeAq.question_id,
        }
      : null,
    isCompleted:
      attempt.status !== "in_progress" ||
      (!activeAq && sortedAqs.length >= (attempt.total_questions || 8)),
  });
}

// POST: Submit jawaban -> Analisis Pola -> AI Scaffolding (bila salah kali pertama) -> Soal Adaptif Berikutnya
export async function POST(req) {
  try {
    const { attemptId, aqId, answer, hintsUsed = 0, forceExpire = false, action } = await req.json();

    const attempt = await dbService.getDoc("attempts", attemptId);
    if (!attempt) {
      return NextResponse.json({ error: "Attempt tidak ditemukan" }, { status: 404 });
    }

    // Catat log siswa keluar tab / halaman saat mengerjakan
    if (action === "tab_leave") {
      if (attempt.status !== "in_progress" || attempt.is_paused) {
        return NextResponse.json({
          tabLeaveCount: Number(attempt.tab_leave_count || 0),
          isPaused: Boolean(attempt.is_paused),
          pauseReason: attempt.pause_reason || null,
        });
      }

      const nextCount = Number(attempt.tab_leave_count || 0) + 1;
      const shouldAutoPause = nextCount > 3;
      const updatePayload = {
        tab_leave_count: nextCount,
      };
      if (shouldAutoPause) {
        updatePayload.is_paused = true;
        updatePayload.paused_at = new Date().toISOString();
        updatePayload.pause_reason = "tab_leave_limit";
      }
      await dbService.updateDoc("attempts", attemptId, updatePayload);
      await syncRealtimeState(`attempts/${attemptId}`, {
        is_paused: shouldAutoPause,
        pause_reason: shouldAutoPause ? "tab_leave_limit" : null,
        tab_leave_count: nextCount,
      });
      await syncRealtimeState(`rooms/${attempt.room_id}`, { live_tick: Date.now() });
      return NextResponse.json({
        tabLeaveCount: nextCount,
        isPaused: shouldAutoPause,
        pauseReason: shouldAutoPause ? "tab_leave_limit" : null,
      });
    }

    const room = await dbService.getDoc("rooms", attempt.room_id);

    // Jika dipicu karena waktu habis (Auto-Expire)
    if (forceExpire) {
      const [allAqs, hintLogs] = await Promise.all([
        dbService.findWhere("attempt_questions", "attempt_id", attemptId),
        dbService.findWhere("hint_logs", "attempt_id", attemptId),
      ]);
      const { finalPercentage, hintBehavior, aspectScores, adaptiveProfile } =
        await finalizeAttempt({
          attempt,
          allAqs,
          hintLogs,
          statusOverride: "expired",
        });

      generateAttemptAnalysis({
        studentName: attempt.student_name,
        totalScore: finalPercentage,
        aspectScores,
        hintBehavior,
        adaptiveSummary: adaptiveProfile,
      })
        .then(async (aiAnalysis) => {
          if (aiAnalysis) {
            await dbService.updateDoc("attempts", attemptId, { ai_analysis: aiAnalysis });
          }
        })
        .catch(() => {});

      return NextResponse.json({ completed: true, status: "expired" });
    }

    const attemptQuestion = await dbService.getDoc("attempt_questions", aqId);
    if (!attemptQuestion) {
      return NextResponse.json({ error: "Soal tidak valid" }, { status: 404 });
    }

    // Validasi jawaban menggunakan snapshot soal terisolasi
    const questionForCheck =
      attemptQuestion.question_snapshot && attemptQuestion.question_snapshot.answer_key
        ? attemptQuestion.question_snapshot
        : await dbService.getDoc("questions", attemptQuestion.question_id);

    const isCorrect = checkAnswer(questionForCheck, answer);
    const prevSubmissions = Number(attemptQuestion.submission_attempts || 0);
    const hintsEnabled = room ? room.hints_enabled !== false : true;
    const maxHints = Number(room?.max_hints_per_question || attempt.max_hints_per_question || 5);

    // ALUR SCAFFOLDING & PENGERJAAN KEMBALI:
    // Jika jawaban pertama kali belum tepat dan AI Scaffolding aktif:
    // Jangan langsung pindah soal atau membocorkan jawaban — aktifkan bantuan bertahap dan beri kesempatan mencoba lagi.
    if (!isCorrect && hintsEnabled && prevSubmissions === 0) {
      const nextHintStep = Math.min(maxHints, Number(hintsUsed || 0) + 1);
      const qDoc = await dbService.getDoc("questions", attemptQuestion.question_id);
      let fullHints = qDoc?.cached_hints;
      if (!fullHints || fullHints.length < 5) {
        fullHints = await generateHints(qDoc || attemptQuestion.question_snapshot);
        if (qDoc) {
          await dbService.updateDoc("questions", attemptQuestion.question_id, {
            cached_hints: fullHints,
          });
        }
      }

      const safeHints = normalizeHintList(fullHints, nextHintStep);

      // Catat hint_logs jika ada step baru yang otomatis dibuka
      if (nextHintStep > Number(hintsUsed || 0)) {
        await dbService.addDoc("hint_logs", {
          attempt_id: attemptId,
          question_id: attemptQuestion.question_id,
          step: nextHintStep,
          trigger: "auto_scaffolding_on_error",
          created_at: new Date().toISOString(),
        });

        await dbService.updateDoc("attempts", attemptId, {
          total_hints_used: (attempt.total_hints_used || 0) + 1,
        });
      }

      await dbService.updateDoc("attempt_questions", aqId, {
        submission_attempts: 1,
        initial_answer: answer,
        initial_is_correct: false,
        had_error_before_retry: true,
        hints_opened: nextHintStep,
        is_answered: false,
      });

      return NextResponse.json({
        completed: false,
        needsRetry: true,
        isCorrect: false,
        autoHintStep: nextHintStep,
        hints: safeHints,
        message:
          "Jawabanmu belum tepat. Pelajari petunjuk AI Scaffolding di panel kanan untuk menemukan letak kekeliruanmu, lalu coba jawab kembali!",
      });
    }

    // Finalisasi jawaban pada butir soal ini (jawaban benar atau percobaan ke-2 setelah scaffolding)
    const effectiveHints = Math.max(
      Number(hintsUsed || 0),
      Number(attemptQuestion.hints_opened || 0)
    );
    const finalScore = calculateQuestionScore({
      basePoints: attemptQuestion.points || 10,
      isCorrect,
      hintsUsed: effectiveHints,
    });

    await dbService.updateDoc("attempt_questions", aqId, {
      student_answer: answer,
      is_correct: isCorrect,
      final_score: finalScore,
      hints_opened: effectiveHints,
      submission_attempts: prevSubmissions + 1,
      recovered_after_scaffolding: Boolean(attemptQuestion.had_error_before_retry && isCorrect),
      is_answered: true,
      answered_at: new Date().toISOString(),
    });

    // Ambil seluruh riwayat terbaru untuk analisis pola adaptif
    const [allAqs, hintLogs, allQuestions] = await Promise.all([
      dbService.findWhere("attempt_questions", "attempt_id", attemptId),
      dbService.findWhere("hint_logs", "attempt_id", attemptId),
      dbService.getCollection("questions"),
    ]);

    const sortedAqs = [...allAqs].sort((a, b) => (a.position || 0) - (b.position || 0));
    const completedCount = sortedAqs.filter((aq) => aq.is_answered).length;
    const maxQuestions = attempt.total_questions || 8;

    const usedIds = sortedAqs.map((aq) => aq.question_id);
    const availablePool = allQuestions.filter((q) => {
      const isInRoom =
        Array.isArray(room?.question_ids) && room.question_ids.length > 0
          ? room.question_ids.includes(q.id)
          : q.is_active;
      return isInRoom && !usedIds.includes(q.id);
    });

    // Jika target jumlah soal tercapai ATAU pool soal room sudah habis -> Selesaikan sesi
    if (completedCount >= maxQuestions || availablePool.length === 0) {
      const { finalPercentage, hintBehavior, aspectScores, adaptiveProfile } =
        await finalizeAttempt({
          attempt,
          allAqs: sortedAqs,
          hintLogs,
          statusOverride: "completed",
        });

      // Jalankan interpretasi AI Gemini di background dengan data hasil analisis backend
      generateAttemptAnalysis({
        studentName: attempt.student_name,
        totalScore: finalPercentage,
        aspectScores,
        hintBehavior,
        adaptiveSummary: adaptiveProfile,
      })
        .then(async (aiAnalysis) => {
          if (aiAnalysis) {
            await dbService.updateDoc("attempts", attemptId, {
              ai_analysis: aiAnalysis,
            });
          }
        })
        .catch((aiErr) => {
          console.error("Background AI generation error:", aiErr);
        });

      return NextResponse.json({
        completed: true,
        isCorrect,
        score: finalScore,
        redirectUrl: `/result/${attemptId}`,
      });
    }

    // Pilih soal berikutnya secara adaptif berdasarkan klasifikasi aspek & pola jawaban
    const attemptSeed = attempt.seed || `seed_${attemptId}`;
    const stepSeed = `${attemptSeed}_step_${completedCount + 1}`;
    const rng = createPRNG(stepSeed);

    const { question: nextRawQ, reason, analysis, adaptationMeta } = selectNextQuestion({
      room: room || {},
      availableQuestions: availablePool,
      previousAttemptQuestions: sortedAqs,
      hintLogs,
      rng,
    });

    if (analysis) {
      await dbService.updateDoc("attempts", attemptId, {
        adaptive_profile: analysis,
      });
    }

    if (nextRawQ) {
      const randomizedNextQ = randomizeQuestionOptions(nextRawQ, rng);
      const nextAqId = `aq_${Date.now()}_${completedCount + 1}`;

      await dbService.setDoc("attempt_questions", nextAqId, {
        id: nextAqId,
        attempt_id: attemptId,
        question_id: randomizedNextQ.id,
        position: completedCount + 1,
        question_snapshot: {
          id: randomizedNextQ.id,
          title: randomizedNextQ.title,
          body: randomizedNextQ.body,
          type: randomizedNextQ.type,
          options: randomizedNextQ.options,
          aspect: randomizedNextQ.aspect,
          answer_key: randomizedNextQ.answer_key,
        },
        aspect: randomizedNextQ.aspect,
        points: randomizedNextQ.points || 10,
        selection_reason: reason,
        adaptation_meta: adaptationMeta || null,
        submission_attempts: 0,
        had_error_before_retry: false,
        hints_opened: 0,
        is_answered: false,
      });
    }

    return NextResponse.json({
      completed: false,
      needsRetry: false,
      isCorrect,
      score: finalScore,
      selectionReason: reason,
    });
  } catch (error) {
    console.error("Play submit error:", error);
    return NextResponse.json(
      { error: "Terjadi gangguan saat memproses jawaban." },
      { status: 500 }
    );
  }
}
