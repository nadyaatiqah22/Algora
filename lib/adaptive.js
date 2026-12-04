// lib/adaptive.js
// Adaptive Learning Engine ALGORA berbasis Pola Jawaban & Klasifikasi 4 Aspek Computational Thinking
// Catatan desain: Pemilihan soal murni berbasis analisis pola jawaban, riwayat kesalahan, dan respons
// terhadap AI Scaffolding per aspek CT (TANPA sistem level kesulitan mudah/sedang/sulit).
import { shuffleArray } from "./randomizer.js";

export const ALL_ASPECTS = [
  "decomposition",
  "pattern_recognition",
  "abstraction",
  "algorithmic",
];

export const ASPECT_LABELS = {
  decomposition: "Dekomposisi",
  pattern_recognition: "Pengenalan Pola",
  abstraction: "Abstraksi",
  algorithmic: "Berpikir Algoritmik",
};

export const HINT_STAGE_NAMES = {
  1: "Pemantik",
  2: "Konsep",
  3: "Struktur",
  4: "Contoh",
  5: "Solusi Lengkap",
};

/**
 * Menganalisis riwayat jawaban, pola kesalahan berulang, frekuensi hint,
 * dan perkembangan kemandirian siswa pada setiap aspek Berpikir Komputasional.
 */
export function analyzeStudentPattern({
  previousAttemptQuestions = [],
  hintLogs = [],
  availableQuestions = [],
} = {}) {
  const answeredAqs = [...previousAttemptQuestions]
    .filter((aq) => aq && aq.is_answered)
    .sort((a, b) => (a.position || 0) - (b.position || 0));

  // Hitung frekuensi tahap AI Scaffolding (1..5) dari hint_logs
  const hintStageFrequency = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const hintLogsByQuestion = {};

  for (const log of hintLogs || []) {
    const step = Number(log.step);
    if (step >= 1 && step <= 5) {
      hintStageFrequency[step] = (hintStageFrequency[step] || 0) + 1;
    }
    if (log.question_id) {
      if (!hintLogsByQuestion[log.question_id]) {
        hintLogsByQuestion[log.question_id] = [];
      }
      hintLogsByQuestion[log.question_id].push(step);
    }
  }

  // Jika hintLogs kosong (misal pada data lama), rekonstruksi estimasi tahap dari hints_opened
  const totalLoggedHints = Object.values(hintStageFrequency).reduce((a, b) => a + b, 0);
  if (totalLoggedHints === 0) {
    for (const aq of answeredAqs) {
      const opened = Math.min(5, Math.max(0, Number(aq.hints_opened || 0)));
      for (let s = 1; s <= opened; s++) {
        hintStageFrequency[s] += 1;
      }
    }
  }

  const aspectProfiles = {};

  for (const aspect of ALL_ASPECTS) {
    const aspectAqs = answeredAqs.filter(
      (aq) => (aq.aspect || aq.question_snapshot?.aspect) === aspect
    );

    const answered = aspectAqs.length;
    let correct = 0;
    let errors = 0;
    let hadRetryErrors = 0;
    let totalPoints = 0;
    let earnedPoints = 0;
    let totalHints = 0;
    let maxHintStep = 0;
    let independentSuccesses = 0;
    let withinQuestionRecoveries = 0;
    let crossQuestionRecoveries = 0;

    const timeline = [];
    let hadPriorDifficultyInAspect = false;
    let priorHintCount = 0;

    for (const aq of aspectAqs) {
      const isCorrect = Boolean(aq.is_correct);
      const hintsOpened = Number(aq.hints_opened || 0);
      const hadRetry = Boolean(aq.had_error_before_retry);
      const points = Number(aq.points || aq.question_snapshot?.points || 10);
      const finalScore =
        aq.final_score !== undefined ? Number(aq.final_score) : isCorrect ? points : 0;

      totalPoints += points;
      earnedPoints += finalScore;
      totalHints += hintsOpened;
      if (hintsOpened > maxHintStep) maxHintStep = hintsOpened;

      const qLogs = hintLogsByQuestion[aq.question_id] || [];
      if (qLogs.length > 0) {
        maxHintStep = Math.max(maxHintStep, ...qLogs);
      }

      if (isCorrect) {
        correct += 1;
        if (hintsOpened === 0 && !hadRetry) {
          independentSuccesses += 1;
        }
      } else {
        errors += 1;
      }

      if (hadRetry) {
        hadRetryErrors += 1;
      }

      let recoveredThisQuestion = false;
      if (hadRetry && isCorrect) {
        withinQuestionRecoveries += 1;
        recoveredThisQuestion = true;
      } else if (hadPriorDifficultyInAspect && isCorrect && hintsOpened <= priorHintCount) {
        crossQuestionRecoveries += 1;
        recoveredThisQuestion = true;
      }

      if (!isCorrect || hadRetry || hintsOpened >= 2) {
        hadPriorDifficultyInAspect = true;
        priorHintCount = Math.max(priorHintCount, hintsOpened);
      }

      timeline.push({
        position: aq.position,
        questionId: aq.question_id,
        isCorrect,
        hadRetry,
        hintsOpened,
        recovered: recoveredThisQuestion,
      });
    }

    // Hitung kesalahan beruntun di akhir riwayat aspek ini
    let consecutiveErrors = 0;
    for (let i = aspectAqs.length - 1; i >= 0; i--) {
      if (!aspectAqs[i].is_correct) {
        consecutiveErrors += 1;
      } else {
        break;
      }
    }

    const errorRate = answered > 0 ? Math.round((errors / answered) * 100) : 0;
    const accuracyRate = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    const scorePercentage = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
    const avgHints = answered > 0 ? Number((totalHints / answered).toFixed(2)) : 0;
    const recoveredAfterScaffolding = withinQuestionRecoveries + crossQuestionRecoveries;

    const lastAq = aspectAqs[aspectAqs.length - 1] || null;
    const firstAq = aspectAqs[0] || null;

    const latestResult = lastAq
      ? {
          isCorrect: Boolean(lastAq.is_correct),
          hintsOpened: Number(lastAq.hints_opened || 0),
          hadRetry: Boolean(lastAq.had_error_before_retry),
        }
      : null;

    // Deteksi perbaikan kemandirian dari awal ke akhir pada aspek yang sama
    const independenceImproved = Boolean(
      answered >= 2 &&
        firstAq &&
        lastAq &&
        ((!firstAq.is_correct && lastAq.is_correct) ||
          (Number(firstAq.hints_opened || 0) >= 2 &&
            lastAq.is_correct &&
            Number(lastAq.hints_opened || 0) < Number(firstAq.hints_opened || 0)))
    );

    // Klasifikasi tren & status perkembangan aspek
    let trend = "untested";
    let statusLabel = "Belum Diuji";

    if (answered === 0) {
      trend = "untested";
      statusLabel = "Belum Diuji";
    } else if (consecutiveErrors >= 2 || (errors >= 2 && !latestResult.isCorrect)) {
      trend = "struggling";
      statusLabel = "Kesulitan Berulang";
    } else if (!latestResult.isCorrect || errorRate >= 50) {
      trend = "needs_reinforcement";
      statusLabel = "Perlu Penguatan";
    } else if (recoveredAfterScaffolding > 0 || independenceImproved || (avgHints > 1 && latestResult.isCorrect)) {
      trend = "recovering";
      statusLabel = "Berkembang Positif";
    } else {
      trend = "proficient";
      statusLabel = "Menguasai Secara Mandiri";
    }

    const needsReinforcement = trend === "struggling" || trend === "needs_reinforcement";

    aspectProfiles[aspect] = {
      aspect,
      label: ASPECT_LABELS[aspect] || aspect,
      answered,
      correct,
      errors,
      hadRetryErrors,
      totalMistakeEvents: errors + withinQuestionRecoveries,
      errorRate,
      accuracyRate,
      scorePercentage,
      consecutiveErrors,
      totalHints,
      avgHints,
      maxHintStep,
      independentSuccesses,
      recoveredAfterScaffolding,
      independenceImproved,
      latestResult,
      timeline,
      trend,
      statusLabel,
      needsReinforcement,
      reinforcementPriority: 0,
    };
  }

  // Hitung berapa kali berturut-turut aspek terakhir muncul di ekor riwayat
  const lastAnsweredAq = answeredAqs[answeredAqs.length - 1] || null;
  const lastAspect = lastAnsweredAq
    ? lastAnsweredAq.aspect || lastAnsweredAq.question_snapshot?.aspect
    : null;

  let trailingAspectStreak = 0;
  if (lastAspect) {
    for (let i = answeredAqs.length - 1; i >= 0; i--) {
      const asp = answeredAqs[i].aspect || answeredAqs[i].question_snapshot?.aspect;
      if (asp === lastAspect) {
        trailingAspectStreak += 1;
      } else {
        break;
      }
    }
  }

  // Tentukan aspek yang masih punya stok soal di pool
  const availableAspectSet = new Set(
    (availableQuestions || []).map((q) => q.aspect).filter(Boolean)
  );

  // Hitung skor prioritas penguatan per aspek (menggabungkan urgensi kesulitan & progres seimbang)
  for (const aspect of ALL_ASPECTS) {
    const prof = aspectProfiles[aspect];

    if (prof.answered === 0) {
      // Aspek belum diuji mendapat prioritas diagnostik awal yang kuat;
      // jika aspek sebelumnya sudah diulang >=2x, prioritaskan eksplorasi aspek baru
      prof.reinforcementPriority = trailingAspectStreak >= 2 ? 85 : 52;
      continue;
    }

    let priority =
      prof.errors * 30 +
      prof.consecutiveErrors * 28 +
      prof.errorRate * 0.35 +
      prof.avgHints * 7;

    if (!prof.latestResult?.isCorrect) {
      priority += 22;
    } else if (prof.latestResult.hintsOpened >= 3) {
      // Benar namun masih sangat bergantung pada scaffolding -> beri kesempatan penguatan mandiri
      priority += 12;
    }

    if (prof.trend === "recovering") {
      // Sudah membaik setelah bantuan; kurangi urgensi agar aspek lain tetap mendapat porsi
      priority -= 18;
    } else if (prof.trend === "proficient") {
      priority -= 10 + prof.independentSuccesses * 6;
    }

    // Anti-monopoli: jangan mengunci siswa terus-menerus pada 1 aspek jika aspek lain di pool juga butuh evaluasi/penguatan
    if (aspect === lastAspect && trailingAspectStreak >= 2) {
      const otherAspectsNeedAttention = ALL_ASPECTS.some(
        (other) =>
          other !== aspect &&
          availableAspectSet.has(other) &&
          (aspectProfiles[other].answered === 0 ||
            aspectProfiles[other].needsReinforcement ||
            aspectProfiles[other].answered < prof.answered)
      );
      if (otherAspectsNeedAttention) {
        priority -= 55;
      }
    }

    prof.reinforcementPriority = Math.round(priority * 100) / 100;
  }

  // Daftar aspek yang membutuhkan penguatan (diurutkan dari yang paling mendesak)
  const weakAspects = Object.values(aspectProfiles)
    .filter((p) => p.needsReinforcement || p.errors > 0 || p.hadRetryErrors > 0)
    .sort((a, b) => {
      const scoreA = a.errors * 30 + a.consecutiveErrors * 25 + a.errorRate + a.hadRetryErrors * 10;
      const scoreB = b.errors * 30 + b.consecutiveErrors * 25 + b.errorRate + b.hadRetryErrors * 10;
      return scoreB - scoreA;
    })
    .map((p) => ({
      aspect: p.aspect,
      label: p.label,
      errors: p.errors,
      consecutiveErrors: p.consecutiveErrors,
      errorRate: p.errorRate,
      avgHints: p.avgHints,
      statusLabel: p.statusLabel,
      trend: p.trend,
    }));

  const strongAspects = Object.values(aspectProfiles)
    .filter((p) => p.answered > 0 && p.errors === 0 && (p.independentSuccesses > 0 || p.accuracyRate >= 80))
    .map((p) => ({
      aspect: p.aspect,
      label: p.label,
      accuracyRate: p.accuracyRate,
      independentSuccesses: p.independentSuccesses,
      statusLabel: p.statusLabel,
    }));

  const primaryFocusAspect = weakAspects[0]?.aspect || null;

  // Tahap scaffolding yang paling sering digunakan
  let mostUsedHintStage = null;
  let maxStageCount = 0;
  for (const [stepStr, count] of Object.entries(hintStageFrequency)) {
    if (count > maxStageCount) {
      maxStageCount = count;
      mostUsedHintStage = Number(stepStr);
    }
  }

  const totalHintsUsed = answeredAqs.reduce(
    (sum, aq) => sum + Number(aq.hints_opened || 0),
    0
  );
  const scaffoldingRecoveryCount = Object.values(aspectProfiles).reduce(
    (sum, p) => sum + p.recoveredAfterScaffolding,
    0
  );

  // Status perkembangan keseluruhan
  let progressionStatus = "awal_asesmen";
  let progressionLabel = "Tahap Awal Asesmen";

  if (answeredAqs.length > 0) {
    const anyIndependenceImproved = Object.values(aspectProfiles).some(
      (p) => p.independenceImproved
    );
    if ((scaffoldingRecoveryCount > 0 || anyIndependenceImproved) && weakAspects.length === 0) {
      progressionStatus = "berhasil_mandiri";
      progressionLabel = "Berkembang Menuju Kemandirian";
    } else if (scaffoldingRecoveryCount > 0 || anyIndependenceImproved) {
      progressionStatus = "berkembang_bertahap";
      progressionLabel = "Berkembang dengan Bantuan Scaffolding";
    } else if (weakAspects.length >= 2) {
      progressionStatus = "butuh_penguatan_multi_aspek";
      progressionLabel = "Membutuhkan Penguatan Multi-Aspek";
    } else if (weakAspects.length === 1) {
      progressionStatus = "butuh_penguatan_terfokus";
      progressionLabel = `Fokus Penguatan pada ${ASPECT_LABELS[weakAspects[0].aspect] || weakAspects[0].aspect}`;
    } else {
      progressionStatus = "stabil_mandiri";
      progressionLabel = "Stabil & Mandiri di Seluruh Aspek";
    }
  }

  const adaptationHistory = answeredAqs.map((aq) => {
    const aspect = aq.aspect || aq.question_snapshot?.aspect;
    return {
      position: aq.position,
      question_id: aq.question_id,
      title: aq.question_snapshot?.title || "Butir Soal",
      aspect,
      aspect_label: ASPECT_LABELS[aspect] || aspect,
      is_correct: Boolean(aq.is_correct),
      had_error_before_retry: Boolean(aq.had_error_before_retry),
      recovered_after_scaffolding: Boolean(aq.had_error_before_retry && aq.is_correct),
      hints_opened: Number(aq.hints_opened || 0),
      final_score: aq.final_score ?? 0,
      selection_reason: aq.selection_reason || "",
    };
  });

  return {
    aspectProfiles,
    weakAspects,
    strongAspects,
    primaryFocusAspect,
    hintStageFrequency,
    mostUsedHintStage,
    mostUsedHintStageLabel: mostUsedHintStage ? HINT_STAGE_NAMES[mostUsedHintStage] : null,
    totalHintsUsed,
    scaffoldingRecoveryCount,
    progressionStatus,
    progressionLabel,
    lastAspect,
    trailingAspectStreak,
    adaptationHistory,
  };
}

/**
 * Memilih soal berikutnya berdasarkan klasifikasi 4 Aspek Berpikir Komputasional
 * dan analisis pola kesulitan siswa (tanpa sistem level kesulitan soal).
 */
export function selectNextQuestion({
  room = {},
  availableQuestions = [],
  previousAttemptQuestions = [],
  hintLogs = [],
  rng = Math.random,
}) {
  // Pengaman anti-duplikat: pastikan soal yang sudah pernah diberikan tidak pernah dipilih lagi
  const usedIds = new Set(
    (previousAttemptQuestions || []).map((aq) => aq.question_id).filter(Boolean)
  );
  const pool = (availableQuestions || []).filter((q) => q && q.id && !usedIds.has(q.id));

  if (pool.length === 0) {
    return {
      question: null,
      reason: "Seluruh soal dalam room telah selesai dikerjakan.",
      analysis: null,
      adaptationMeta: null,
    };
  }

  const analysis = analyzeStudentPattern({
    previousAttemptQuestions,
    hintLogs,
    availableQuestions: pool,
  });

  // Jika guru menonaktifkan mode adaptif pada room: pilih acak dari pool yang belum dipakai
  if (room.adaptive_enabled === false) {
    const randomIndex = Math.floor(rng() * pool.length);
    return {
      question: pool[randomIndex],
      reason: "Mode non-adaptif: soal dipilih secara acak dari bank soal room.",
      analysis,
      adaptationMeta: {
        mode: "non_adaptive",
        targetAspect: pool[randomIndex].aspect,
      },
    };
  }

  const candidateAspects = [
    ...new Set(pool.map((q) => q.aspect).filter(Boolean)),
  ];

  // Kelompokkan aspek berdasarkan skor prioritas penguatan (seri diacak deterministik)
  const groupedByPriority = {};
  for (const asp of candidateAspects) {
    const priority = analysis.aspectProfiles[asp]?.reinforcementPriority ?? 40;
    const key = Math.round(priority * 100) / 100;
    if (!groupedByPriority[key]) groupedByPriority[key] = [];
    groupedByPriority[key].push(asp);
  }

  const sortedPriorities = Object.keys(groupedByPriority)
    .map(Number)
    .sort((a, b) => b - a);

  const rankedAspects = [];
  for (const prio of sortedPriorities) {
    rankedAspects.push(...shuffleArray(groupedByPriority[prio], rng));
  }

  const targetAspect = rankedAspects[0];
  const aspectCandidates = pool.filter((q) => q.aspect === targetAspect);
  const chosen = aspectCandidates[Math.floor(rng() * aspectCandidates.length)] || pool[0];

  const profile = analysis.aspectProfiles[targetAspect] || {};
  const label = ASPECT_LABELS[targetAspect] || targetAspect;
  let reason = "";

  if (!profile.answered || profile.answered === 0) {
    reason = `Diagnostik Awal (${label}): Memetakan pemahaman awal siswa pada aspek ${label}.`;
  } else if (profile.consecutiveErrors >= 2) {
    reason = `Penguatan Pola Kesulitan (${label}): Terdeteksi ${profile.errors} kesalahan (${profile.consecutiveErrors} beruntun). Memberikan soal aspek ${label} pada konteks berbeda untuk memperkuat pemahaman.`;
  } else if (profile.latestResult && !profile.latestResult.isCorrect) {
    reason = `Penguatan Aspek (${label}): Jawaban sebelumnya pada aspek ${label} belum tepat. Memberikan latihan penguatan terarah dengan dukungan AI Scaffolding.`;
  } else if (profile.latestResult && profile.latestResult.hintsOpened >= 3) {
    reason = `Latihan Kemandirian (${label}): Siswa sebelumnya memerlukan ${profile.latestResult.hintsOpened} tahap bantuan AI; menguji pemahaman ulang menuju pengerjaan mandiri.`;
  } else if (profile.trend === "recovering") {
    reason = `Konsolidasi Progres (${label}): Siswa menunjukkan peningkatan pemahaman setelah AI Scaffolding; mengukur konsistensi penerapan konsep.`;
  } else if (
    analysis.primaryFocusAspect &&
    analysis.primaryFocusAspect !== targetAspect &&
    analysis.trailingAspectStreak >= 2
  ) {
    const focusLabel = ASPECT_LABELS[analysis.primaryFocusAspect] || analysis.primaryFocusAspect;
    reason = `Progres Lintas Aspek (${label}): Menjaga kesinambungan penguasaan seluruh pilar CT selain penguatan ${focusLabel}.`;
  } else {
    reason = `Asesmen Adaptif (${label}): Melanjutkan evaluasi dan pendalaman konsep pada aspek ${label}.`;
  }

  return {
    question: chosen,
    reason,
    analysis,
    adaptationMeta: {
      mode: "adaptive_pattern",
      targetAspect,
      targetAspectLabel: label,
      trend: profile.trend || "untested",
      reinforcementPriority: profile.reinforcementPriority ?? 0,
      weakAspects: analysis.weakAspects.map((w) => w.aspect),
      progressionStatus: analysis.progressionStatus,
    },
  };
}
