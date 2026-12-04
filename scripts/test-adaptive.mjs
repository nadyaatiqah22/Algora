// scripts/test-adaptive.mjs
// Pengujian otomatis 5 skenario Adaptive Learning Engine ALGORA (Skenario A - E)
import assert from "node:assert/strict";
import { analyzeStudentPattern, selectNextQuestion } from "../lib/adaptive.js";
import { createPRNG } from "../lib/randomizer.js";
import { checkAnswer, calculateQuestionScore } from "../lib/scoring.js";

const mockPool = [
  { id: "q_d1", aspect: "decomposition", type: "mcq", points: 10 },
  { id: "q_d2", aspect: "decomposition", type: "mcq", points: 10 },
  { id: "q_d3", aspect: "decomposition", type: "mcq", points: 10 },
  { id: "q_p1", aspect: "pattern_recognition", type: "short_answer", points: 10 },
  { id: "q_p2", aspect: "pattern_recognition", type: "mcq", points: 10 },
  { id: "q_p3", aspect: "pattern_recognition", type: "short_answer", points: 10 },
  { id: "q_p4", aspect: "pattern_recognition", type: "mcq", points: 10 },
  { id: "q_a1", aspect: "abstraction", type: "mcq", points: 10 },
  { id: "q_a2", aspect: "abstraction", type: "short_answer", points: 10 },
  { id: "q_g1", aspect: "algorithmic", type: "ordering", points: 10 },
  { id: "q_g2", aspect: "algorithmic", type: "mcq", points: 10 },
  { id: "q_g3", aspect: "algorithmic", type: "ordering", points: 10 },
];

// Skenario A: Siswa mengalami kesulitan berulang pada Pengenalan Pola
{
  const history = [
    { position: 1, question_id: "q_d1", aspect: "decomposition", is_answered: true, is_correct: true, hints_opened: 0, points: 10, final_score: 10 },
    { position: 2, question_id: "q_p1", aspect: "pattern_recognition", is_answered: true, is_correct: false, hints_opened: 2, points: 10, final_score: 0 },
    { position: 3, question_id: "q_a1", aspect: "abstraction", is_answered: true, is_correct: true, hints_opened: 0, points: 10, final_score: 10 },
    { position: 4, question_id: "q_g1", aspect: "algorithmic", is_answered: true, is_correct: true, hints_opened: 0, points: 10, final_score: 10 },
    { position: 5, question_id: "q_p2", aspect: "pattern_recognition", is_answered: true, is_correct: false, hints_opened: 3, points: 10, final_score: 0 },
  ];

  const { question, reason, analysis } = selectNextQuestion({
    room: { adaptive_enabled: true },
    availableQuestions: mockPool,
    previousAttemptQuestions: history,
    rng: createPRNG("scen_a"),
  });

  assert.equal(analysis.primaryFocusAspect, "pattern_recognition");
  assert.equal(analysis.aspectProfiles.pattern_recognition.consecutiveErrors, 2);
  assert.equal(analysis.aspectProfiles.pattern_recognition.trend, "struggling");
  assert.equal(question.aspect, "pattern_recognition");
  assert.ok(!history.some((h) => h.question_id === question.id), "Tidak boleh mengirim soal duplikat");
  assert.ok(reason.includes("Pengenalan Pola"));
  console.log("✓ Skenario A (Kesulitan berulang & penguatan non-duplikat) PASS");
}

// Skenario B: Siswa salah / butuh AI Scaffolding, lalu berhasil memperbaiki jawaban / soal berikutnya
{
  const history = [
    { position: 1, question_id: "q_p1", aspect: "pattern_recognition", is_answered: true, is_correct: true, had_error_before_retry: true, hints_opened: 2, points: 10, final_score: 9 },
    { position: 2, question_id: "q_d1", aspect: "decomposition", is_answered: true, is_correct: true, hints_opened: 0, points: 10, final_score: 10 },
  ];
  const hintLogs = [
    { question_id: "q_p1", step: 1 },
    { question_id: "q_p1", step: 2 },
  ];

  const analysis = analyzeStudentPattern({
    previousAttemptQuestions: history,
    hintLogs,
    availableQuestions: mockPool,
  });

  assert.equal(analysis.aspectProfiles.pattern_recognition.recoveredAfterScaffolding, 1);
  assert.equal(analysis.aspectProfiles.pattern_recognition.trend, "recovering");
  assert.equal(analysis.scaffoldingRecoveryCount, 1);
  assert.equal(analysis.hintStageFrequency[1], 1);
  assert.equal(analysis.hintStageFrequency[2], 1);
  console.log("✓ Skenario B (Pemulihan setelah AI Scaffolding tercatat) PASS");
}

// Skenario C: Kemampuan berbeda (Dekomposisi baik, Berpikir Algoritmik kesulitan)
{
  const history = [
    { position: 1, question_id: "q_d1", aspect: "decomposition", is_answered: true, is_correct: true, hints_opened: 0, points: 10, final_score: 10 },
    { position: 2, question_id: "q_a1", aspect: "abstraction", is_answered: true, is_correct: true, hints_opened: 0, points: 10, final_score: 10 },
    { position: 3, question_id: "q_p1", aspect: "pattern_recognition", is_answered: true, is_correct: true, hints_opened: 0, points: 10, final_score: 10 },
    { position: 4, question_id: "q_g1", aspect: "algorithmic", is_answered: true, is_correct: false, hints_opened: 2, points: 10, final_score: 0 },
  ];

  const { question, analysis } = selectNextQuestion({
    room: { adaptive_enabled: true },
    availableQuestions: mockPool,
    previousAttemptQuestions: history,
    rng: createPRNG("scen_c"),
  });

  assert.equal(analysis.aspectProfiles.decomposition.trend, "proficient");
  assert.equal(analysis.primaryFocusAspect, "algorithmic");
  assert.equal(question.aspect, "algorithmic");
  console.log("✓ Skenario C (Diferensiasi kekuatan & kelemahan spesifik aspek) PASS");
}

// Skenario D: Perkembangan kemandirian (dari banyak hint menjadi mandiri)
{
  const history = [
    { position: 1, question_id: "q_d1", aspect: "decomposition", is_answered: true, is_correct: true, hints_opened: 4, points: 10, final_score: 8 },
    { position: 2, question_id: "q_d2", aspect: "decomposition", is_answered: true, is_correct: true, hints_opened: 0, points: 10, final_score: 10 },
  ];

  const analysis = analyzeStudentPattern({
    previousAttemptQuestions: history,
    availableQuestions: mockPool,
  });

  assert.equal(analysis.aspectProfiles.decomposition.independenceImproved, true);
  assert.equal(analysis.aspectProfiles.decomposition.independentSuccesses, 1);
  assert.equal(analysis.progressionStatus, "berhasil_mandiri");
  console.log("✓ Skenario D (Perkembangan kemandirian dari banyak hint ke mandiri) PASS");
}

// Skenario E: Kesulitan di beberapa aspek -> prioritas berdasarkan bukti tanpa mengabaikan aspek lain
{
  const history = [
    { position: 1, question_id: "q_p1", aspect: "pattern_recognition", is_answered: true, is_correct: false, hints_opened: 2, points: 10, final_score: 0 },
    { position: 2, question_id: "q_p2", aspect: "pattern_recognition", is_answered: true, is_correct: false, hints_opened: 3, points: 10, final_score: 0 },
    { position: 3, question_id: "q_g1", aspect: "algorithmic", is_answered: true, is_correct: false, hints_opened: 1, points: 10, final_score: 0 },
  ];

  // Cek bahwa saat baru 1x salah beruntun di akhir pada algorithmic & belum uji dekomposisi/abstraksi,
  // atau setelah penguatan beruntun 2x pada aspek sama, aspek lain tetap diberi kesempatan:
  const step1 = selectNextQuestion({
    room: { adaptive_enabled: true },
    availableQuestions: mockPool,
    previousAttemptQuestions: history,
    rng: createPRNG("scen_e1"),
  });
  assert.equal(step1.analysis.weakAspects[0].aspect, "pattern_recognition");
  assert.equal(step1.analysis.weakAspects[1].aspect, "algorithmic");

  // Simulasikan pattern_recognition sudah muncul 2x berturut-turut di akhir -> anti-monopoli rotasi ke aspek lain yang butuh penguatan/belum diuji
  const historyStreak = [
    ...history,
    { position: 4, question_id: "q_p3", aspect: "pattern_recognition", is_answered: true, is_correct: false, hints_opened: 2, points: 10, final_score: 0 },
    { position: 5, question_id: "q_p4", aspect: "pattern_recognition", is_answered: true, is_correct: false, hints_opened: 2, points: 10, final_score: 0 },
  ];
  const step2 = selectNextQuestion({
    room: { adaptive_enabled: true },
    availableQuestions: mockPool,
    previousAttemptQuestions: historyStreak,
    rng: createPRNG("scen_e2"),
  });
  assert.notEqual(step2.question.aspect, "pattern_recognition", "Anti-monopoli: tidak mengunci selamanya di 1 aspek jika aspek lain belum teruji/butuh penguatan");

  // Cek juga fungsi scoring short_answer & penalti hint
  assert.equal(
    checkAnswer({ type: "short_answer", answer_key: { accepted: ["cpu", "prosesor"] } }, " CPU "),
    true
  );
  assert.equal(calculateQuestionScore({ basePoints: 10, isCorrect: true, hintsUsed: 2 }), 9);

  console.log("✓ Skenario E (Multi-aspek lemah, anti-monopoli progres seimbang & scoring) PASS");
}

console.log("\nSEMUA PENGUJIAN ADAPTIVE LEARNING ENGINE (SKENARIO A - E) BERHASIL!");
