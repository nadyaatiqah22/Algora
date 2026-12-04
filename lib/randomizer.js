// lib/randomizer.js
// Utilitas pengacakan deterministik menggunakan seed per attempt dan pengacakan opsi / order

/**
 * Linear Congruential Generator (LCG) untuk PRNG berbasis string seed.
 * Menghasilkan fungsi acak () => float [0, 1) yang konsisten untuk seed yang sama.
 */
export function createPRNG(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 16777619);
  }

  let s = h >>> 0;
  return function nextRandom() {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Fisher-Yates shuffle menggunakan RNG yang diberikan.
 */
export function shuffleArray(array, rng = Math.random) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Acak opsi MCQ atau urutan item Ordering per siswa/attempt secara terisolasi.
 * Untuk MCQ: opsi diacak dan diberi label huruf baru A, B, C, D...
 * Kunci jawaban yang benar dipetakan ke key baru agar validasi penilaian tetap tepat 100%.
 * Untuk Ordering: urutan opsi tampilan awal diacak, sementara `answer_key.order` tetap mempertahankan urutan id/kunci benarnya.
 */
export function randomizeQuestionOptions(rawQuestion, rng = Math.random) {
  if (!rawQuestion) return rawQuestion;

  const q = JSON.parse(JSON.stringify(rawQuestion));

  // 1. Pengacakan Opsi MCQ
  if (q.type === "mcq" && Array.isArray(q.options) && q.options.length > 0) {
    const originalKey = q.answer_key?.correct || (typeof q.answer_key === "string" ? q.answer_key : "");
    const correctOpt = q.options.find(opt => String(opt.key).toUpperCase() === String(originalKey).toUpperCase());

    // Acak urutan array opsi
    const shuffledOptions = shuffleArray(q.options, rng);

    // Tetapkan label baru A, B, C, D...
    const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];
    let newCorrectKey = "";

    const reassignedOptions = shuffledOptions.map((opt, idx) => {
      const newKey = letters[idx] || String(idx + 1);
      if (correctOpt && opt.text === correctOpt.text) {
        newCorrectKey = newKey;
      }
      return {
        key: newKey,
        text: opt.text,
      };
    });

    q.options = reassignedOptions;
    if (newCorrectKey) {
      q.answer_key = { correct: newCorrectKey };
    }
  }

  // 2. Pengacakan Tampilan Awal Item Ordering (Reorder)
  if ((q.type === "ordering" || q.type === "reorder") && Array.isArray(q.options) && q.options.length > 0) {
    // Acak urutan tampilan awal agar tidak langsung dalam keadaan tersusun benar
    q.options = shuffleArray(q.options, rng);
  }

  return q;
}
