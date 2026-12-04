// lib/scoring.js
// Penilaian skor jawaban, penalti hint, dan pengelompokan 4 Aspek Computational Thinking

export const ASPECTS = {
  decomposition: "Dekomposisi",
  pattern_recognition: "Pengenalan Pola",
  abstraction: "Abstraksi",
  algorithmic: "Berpikir Algoritmik",
};

/**
 * Validasi kebenaran jawaban siswa
 */
export function checkAnswer(question, studentAnswer) {
  if (!question || studentAnswer === undefined || studentAnswer === null) {
    return false;
  }

  const type = question.type;
  const key = question.answer_key;

  if (type === "mcq") {
    const correctOption = key?.correct || (typeof key === "string" ? key : "");
    return String(studentAnswer).trim().toUpperCase() === String(correctOption).trim().toUpperCase();
  }

  if (type === "short_answer" || type === "short") {
    const accepted = Array.isArray(key?.accepted) ? key.accepted : [key?.correct || key];
    const cleanedAnswer = String(studentAnswer).trim().toLowerCase();
    return accepted.some(acc => String(acc).trim().toLowerCase() === cleanedAnswer);
  }

  if (type === "ordering" || type === "reorder") {
    const correctOrder = key?.order || [];
    if (!Array.isArray(studentAnswer) || !Array.isArray(correctOrder)) return false;
    if (studentAnswer.length !== correctOrder.length) return false;
    return studentAnswer.every((val, idx) => String(val) === String(correctOrder[idx]));
  }

  return false;
}

/**
 * Kalkulasi skor satu butir soal dengan penalti hint (5% per langkah petunjuk)
 */
export function calculateQuestionScore({ basePoints = 10, isCorrect, hintsUsed = 0 }) {
  if (!isCorrect) return 0;
  // Penalti 5% per hint yang dibuka
  const penaltyFactor = Math.max(0, 1 - (hintsUsed * 0.05));
  return Math.round(basePoints * penaltyFactor * 10) / 10;
}

/**
 * Analisis perilaku penggunaan hint siswa
 */
export function categorizeHintBehavior(totalHintsUsed, totalQuestions) {
  if (totalQuestions === 0 || totalHintsUsed === 0) return "Mandiri";
  const avg = totalHintsUsed / totalQuestions;
  if (avg <= 1.0) return "Mandiri";
  if (avg <= 2.5) return "Produktif";
  if (avg <= 4.0) return "Moderat";
  return "Ketergantungan";
}

/**
 * Profiling capaian 4 aspek Computational Thinking
 */
export function calculateAspectScores(attemptQuestions = []) {
  const aspectStats = {
    decomposition: { correct: 0, total: 0, points: 0, maxPoints: 0 },
    pattern_recognition: { correct: 0, total: 0, points: 0, maxPoints: 0 },
    abstraction: { correct: 0, total: 0, points: 0, maxPoints: 0 },
    algorithmic: { correct: 0, total: 0, points: 0, maxPoints: 0 },
  };

  attemptQuestions.forEach(aq => {
    const aspect = aq.aspect || "decomposition";
    if (!aspectStats[aspect]) {
      aspectStats[aspect] = { correct: 0, total: 0, points: 0, maxPoints: 0 };
    }

    aspectStats[aspect].total += 1;
    aspectStats[aspect].maxPoints += (aq.points || 10);
    if (aq.is_correct) {
      aspectStats[aspect].correct += 1;
      aspectStats[aspect].points += (aq.final_score || 10);
    }
  });

  const result = {};
  for (const [key, val] of Object.entries(aspectStats)) {
    const percent = val.maxPoints > 0 ? Math.round((val.points / val.maxPoints) * 100) : 0;
    result[key] = {
      label: ASPECTS[key] || key,
      percentage: percent,
      correct: val.correct,
      total: val.total,
    };
  }

  return result;
}
