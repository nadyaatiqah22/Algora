// lib/gemini.js
import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;
const modelName = process.env.GEMINI_MODEL || "gemini-3-flash-preview";

// 1. Fallback Cerdas Statis 5-Step Scaffolding per 4 Aspek CT (Bahasa Komunikatif Siswa SMK)
export const CT_FALLBACK_HINTS = {
  decomposition: [
    {
      step: 1,
      name: "pemantik",
      content: "Coba baca ulang studi kasusnya pelan-pelan. Menurutmu, masalah besar ini sebenarnya terdiri dari bagian tugas kecil apa saja yang perlu ditangani?",
    },
    {
      step: 2,
      name: "konsep",
      content: "Ingat konsep Dekomposisi: saat menghadapi masalah atau proyek kompleks (misal di dunia kerja/bengkel/IT), kita memecahnya menjadi sub-masalah kecil agar mudah diselesaikan satu per satu.",
    },
    {
      step: 3,
      name: "struktur",
      content: "Mari kita urai secara terstruktur: (1) Identifikasi tujuan akhir soal, (2) Bagi menjadi komponen/tahap utama, lalu (3) Cek mana komponen atau urutan awal yang paling logis.",
    },
    {
      step: 4,
      name: "contoh",
      content: "Contoh kasus serupa: Saat merakit atau servis komputer di lab TKJ, teknisi tidak langsung membongkar semuanya acak, melainkan membagi cek bagian daya (PSU), memori (RAM), lalu penyimpanan (SSD).",
    },
    {
      step: 5,
      name: "solusi_lengkap",
      content: "Alur penyelesaian menyeluruh: Pisahkan soal menjadi bagian persiapan, proses inti, dan hasil akhir. Eliminasi opsi yang melompati pembagian tugas atau bertindak tanpa pemetaan komponen, lalu pilih jawaban yang paling mencerminkan pemecahan masalah terstruktur.",
    },
  ],
  pattern_recognition: [
    {
      step: 1,
      name: "pemantik",
      content: "Amati kembali data, angka, atau kejadian yang tertulis pada soal. Adakah kesamaan ciri atau aturan yang terus berulang dari satu bagian ke bagian berikutnya?",
    },
    {
      step: 2,
      name: "konsep",
      content: "Ingat konsep Pengenalan Pola (Pattern Recognition): menemukan keteraturan, hubungan berulang, atau tren yang konsisten agar kita bisa memprediksi kondisi berikutnya.",
    },
    {
      step: 3,
      name: "struktur",
      content: "Uji secara berurutan: bandingkan elemen ke-1 dengan ke-2, lalu ke-2 dengan ke-3. Catat selisih, rasio, atau aturan perpindahan yang selalu berlaku sama.",
    },
    {
      step: 4,
      name: "contoh",
      content: "Contoh kasus serupa: Pada jadwal piket atau pemantauan trafik jaringan, jika lonjakan trafik selalu terjadi setiap jam 10.00 dan 14.00, pola waktu itu dipakai untuk memprediksi jam padat berikutnya.",
    },
    {
      step: 5,
      name: "solusi_lengkap",
      content: "Alur penyelesaian menyeluruh: Setelah menemukan aturan perubahan yang konsisten antar elemen berurutan, terapkan aturan persis yang sama ke data terakhir pada soal untuk memperoleh nilai atau kesimpulan akhirnya.",
    },
  ],
  abstraction: [
    {
      step: 1,
      name: "pemantik",
      content: "Dari seluruh cerita di soal, informasi mana yang benar-benar menentukan jawaban, dan detail mana yang sebenarnya hanya pelengkap atau pengalih fokus?",
    },
    {
      step: 2,
      name: "konsep",
      content: "Ingat konsep Abstraksi: menyaring informasi penting (esensial) dan mengabaikan detail tidak relevan agar inti masalah menjadi jelas dan sederhana.",
    },
    {
      step: 3,
      name: "struktur",
      content: "Langkah ringkas: (1) Tandai kata kunci, syarat utama, atau atribut pembeda unik, (2) Coret detail latar cerita yang tidak memengaruhi hasil, (3) Fokus pada inti syarat tersebut.",
    },
    {
      step: 4,
      name: "contoh",
      content: "Contoh kasus serupa: Pada kartu pelajar atau sistem login sekolah, warna baju atau hobi siswa tidak diperlukan untuk membedakan akun secara unik—yang paling penting adalah NIS atau ID unik.",
    },
    {
      step: 5,
      name: "solusi_lengkap",
      content: "Alur penyelesaian menyeluruh: Ambil hanya parameter atau syarat inti yang tersisa setelah menyaring cerita pengalih, lalu cocokan langsung dengan kriteria yang ditanyakan soal.",
    },
  ],
  algorithmic: [
    {
      step: 1,
      name: "pemantik",
      content: "Coba bayangkan kamu sedang memberi instruksi ke komputer atau temanmu: langkah mana yang harus dikerjakan lebih dulu sebelum langkah berikutnya bisa berjalan?",
    },
    {
      step: 2,
      name: "konsep",
      content: "Ingat konsep Berpikir Algoritmik: menyusun langkah kerja atau alur logika (input → proses/kondisi → output) secara runtut, pasti, dan tidak boleh terbalik.",
    },
    {
      step: 3,
      name: "struktur",
      content: "Susun secara bertahap: (1) Apa kondisi atau bahan awal (input)? (2) Apa syarat keputusan (jika-maka) atau proses utamanya? (3) Apa hasil akhir (output) yang dituju?",
    },
    {
      step: 4,
      name: "contoh",
      content: "Contoh kasus serupa: Saat membuat mi instan atau menyambungkan router ke internet, kamu harus menyalakan perangkat dan menyambungkan kabel terlebih dahulu sebelum menguji koneksi ping.",
    },
    {
      step: 5,
      name: "solusi_lengkap",
      content: "Alur penyelesaian menyeluruh: Telusuri (trace) setiap langkah dari awal sampai akhir. Pastikan setiap langkah prasyarat sudah dipenuhi sebelum langkah lanjutan dijalankan, lalu kunci urutan atau logika yang menghasilkan output tepat.",
    },
  ],
};

// 2. Generator 5-Step Scaffolding dengan Gemini AI (Tanpa Membocorkan Jawaban Langsung)
// Batasan AI: Gemini HANYA menyusun bantuan scaffolding untuk soal yang sudah ada di DB;
// tidak pernah membuat soal baru, mengubah kunci jawaban, atau menentukan skor.
export async function generateHints(question) {
  const aspectKey = question.aspect || "decomposition";
  const defaultFallback = CT_FALLBACK_HINTS[aspectKey] || CT_FALLBACK_HINTS.decomposition;

  const currentKey = process.env.GEMINI_API_KEY;
  if (!currentKey) {
    return defaultFallback.map((h) => ({ ...h, source: "fallback" }));
  }

  try {
    const client = new GoogleGenerativeAI(currentKey);
    const activeModel = process.env.GEMINI_MODEL || "gemini-3-flash-preview";
    const model = client.getGenerativeModel({
      model: activeModel,
      generationConfig: { responseMimeType: "application/json" },
    });

    const prompt = `Kamu adalah tutor AI Scaffolding Computational Thinking yang ramah dan komunikatif untuk siswa SMK.
Tugasmu adalah menyusun 5 tahap bantuan bertahap (5-Step AI Scaffolding) untuk membantu siswa memahami cara berpikirnya dan menyelesaikan soal secara mandiri.

TAHAPAN WAJIB:
- Step 1 ("pemantik"): Berikan pertanyaan pemandu ringan agar siswa memikirkan kembali inti permasalahan.
- Step 2 ("konsep"): Ingatkan konsep Computational Thinking (sesuai aspek soal) yang berkaitan dengan masalah ini.
- Step 3 ("struktur"): Bantu siswa menguraikan permasalahan menjadi langkah-langkah berpikir yang lebih terstruktur.
- Step 4 ("contoh"): Berikan ilustrasi atau analogi penyelesaian masalah serupa dari konteks berbeda (misalnya kehidupan sehari-hari atau praktik kejuruan SMK).
- Step 5 ("solusi_lengkap"): Berikan penjelasan alur penyelesaian secara menyeluruh agar siswa paham cara menarik kesimpulan, TANPA langsung menuliskan huruf pilihan jawaban (misal "pilih B") atau langsung menempelkan teks jawaban final mentah — biarkan siswa tetap memilih/mengisi jawabannya sendiri.

ATURAN KERAS:
- Bahasa Indonesia komunikatif, santai namun sopan, mudah dipahami siswa SMK, maksimal 3 kalimat per step.
- Step 1 sampai 4 DILARANG membocorkan jawaban benar.
- Dilarang membuat soal baru atau mengubah isi soal.

Data Soal (dari Bank Soal):
Aspek CT: ${question.aspect}
Judul: ${question.title || "-"}
Isi Soal: ${question.body}
Tipe Soal: ${question.type}
Opsi/Item: ${JSON.stringify(question.options || null)}
Kunci Rahasia (Hanya untuk memvalidasi arah bimbingan, JANGAN dibocorkan mentah): ${JSON.stringify(question.answer_key || {})}

Format JSON yang diwajibkan:
{
  "hints": [
    {"step": 1, "name": "pemantik", "content": "..."},
    {"step": 2, "name": "konsep", "content": "..."},
    {"step": 3, "name": "struktur", "content": "..."},
    {"step": 4, "name": "contoh", "content": "..."},
    {"step": 5, "name": "solusi_lengkap", "content": "..."}
  ]
}`;

    const result = await model.generateContent(prompt);
    const parsed = JSON.parse(result.response.text());

    if (Array.isArray(parsed.hints) && parsed.hints.length === 5) {
      const canonicalNames = ["pemantik", "konsep", "struktur", "contoh", "solusi_lengkap"];
      return parsed.hints.map((h, idx) => ({
        step: idx + 1,
        name: canonicalNames[idx],
        content: h.content || defaultFallback[idx]?.content || "",
        source: "ai",
      }));
    }
    return defaultFallback.map((h) => ({ ...h, source: "fallback" }));
  } catch (err) {
    console.warn("Gemini Hint generation error, fallback used:", err.message);
    return defaultFallback.map((h) => ({ ...h, source: "fallback" }));
  }
}

// 3. Generator Interpretasi Pola Kesulitan & Rekomendasi Strategi Belajar (Gemini AI)
// Batasan AI: Gemini menginterpretasikan hasil analisis backend; TIDAK menentukan skor, ID soal, atau pemilihan soal.
export async function generateAttemptAnalysis(summaryData) {
  const adaptive = summaryData.adaptiveSummary || null;
  const weakList = adaptive?.weakAspects || [];
  const strongList = adaptive?.strongAspects || [];
  const weakNames = weakList.map((w) => w.label).join(", ");
  const strongNames = strongList.map((s) => s.label).join(", ");
  const recoveryCount = adaptive?.scaffoldingRecoveryCount || 0;

  const fallbackStrengths =
    strongList.length > 0
      ? strongList.map(
          (s) => `Menunjukkan penguasaan baik pada aspek ${s.label} (akurasi ${s.accuracyRate}%)`
        )
      : ["Menunjukkan ketekunan menyelesaikan rangkaian asesmen adaptif hingga tuntas"];

  const fallbackGrowthAreas =
    weakList.length > 0
      ? weakList.map(
          (w) => `Perlu latihan penguatan terarah pada aspek ${w.label} (${w.errors} kesalahan tercatat)`
        )
      : ["Pertahankan konsistensi analisis pada studi kasus lintas aspek yang lebih variatif"];

  const fallbackStrategies =
    weakList.length > 0
      ? weakList.map(
          (w) =>
            `Untuk ${w.label}: biasakan menuliskan informasi kunci/pola langkah secara bertahap sebelum memilih jawaban.`
        )
      : [
          "Lanjutkan latihan soal integrasi beberapa aspek CT sekaligus secara mandiri tanpa petunjuk.",
        ];

  const fallbackDifficultyInterpretation =
    weakList.length > 0
      ? `Berdasarkan analisis pola jawaban backend, siswa mengalami tantangan utama pada aspek ${weakNames}${
          recoveryCount > 0
            ? `, namun sudah menunjukkan ${recoveryCount} kali perbaikan setelah memperoleh bimbingan AI Scaffolding`
            : " dan memerlukan penguatan pemahaman konsep secara bertahap"
        }.`
      : `Siswa mampu menyelesaikan seluruh aspek dengan pola berpikir yang konsisten dan ${
          recoveryCount > 0
            ? "berhasil beradaptasi mandiri setelah menggunakan bantuan bertahap."
            : "tingkat kemandirian yang baik."
        }`;

  const defaultAnalysis = {
    headline: `Profil Berpikir Komputasional ${summaryData.studentName} (${adaptive?.progressionLabel || "Selesai"})`,
    summary: `Siswa menyelesaikan asesmen dengan skor ${summaryData.totalScore}% dan gaya penggunaan bantuan ${
      summaryData.hintBehavior || "Mandiri"
    }.${strongNames ? ` Kekuatan menonjol terlihat pada ${strongNames}.` : ""}${
      weakNames ? ` Aspek yang masih perlu diperkuat adalah ${weakNames}.` : ""
    }`,
    difficulty_interpretation: fallbackDifficultyInterpretation,
    strengths: fallbackStrengths,
    growth_areas: fallbackGrowthAreas,
    learning_strategies: fallbackStrategies,
    motivation:
      recoveryCount > 0
        ? "Keren! Kamu mau belajar dari kesalahan dan berhasil memperbaiki pemahaman lewat petunjuk bertahap. Terus asah kemandirianmu!"
        : "Terus latih cara memecah masalah secara terstruktur. Kemampuan berpikir komputasional akan makin tajam dengan latihan konsisten!",
    teacher_diagnostic: {
      intervention_priority:
        summaryData.totalScore < 60 || weakList.some((w) => w.consecutiveErrors >= 2)
          ? "tinggi"
          : summaryData.totalScore < 80 || weakList.length > 0
          ? "sedang"
          : "rendah",
      learning_gap: weakNames
        ? `Kesulitan terdeteksi pada aspek ${weakNames} berdasarkan frekuensi kesalahan dan penggunaan AI Scaffolding.`
        : "Tidak ditemukan kesenjangan signifikan; pemahaman antar aspek relatif merata.",
      actionable_steps: weakList.length > 0
        ? [
            `Berikan latihan penguatan terfokus pada aspek ${weakList[0].label} menggunakan contoh kontekstual SMK.`,
            "Ajak siswa menjelaskan kembali langkah berpikirnya (think-aloud) sebelum mencoba menjawab ulang.",
          ]
        : [
            "Berikan tantangan studi kasus terapan yang menggabungkan beberapa aspek Computational Thinking.",
            "Dorong siswa membantu teman sebaya sebagai tutor sebaya.",
          ],
    },
    source: "fallback",
  };

  const currentKey = process.env.GEMINI_API_KEY;
  if (!currentKey && !genAI) {
    return defaultAnalysis;
  }

  try {
    const client = currentKey ? new GoogleGenerativeAI(currentKey) : genAI;
    const activeModel = process.env.GEMINI_MODEL || modelName || "gemini-3-flash-preview";
    const model = client.getGenerativeModel({
      model: activeModel,
      generationConfig: { responseMimeType: "application/json" },
    });

    const prompt = `Kamu adalah asisten diagnostik pembelajaran Computational Thinking untuk siswa SMK.
Backend ALGORA telah menganalisis pola jawaban siswa berikut ini. Tugasmu HANYA menginterpretasikan hasil analisis backend, menjelaskan kemungkinan letak kesulitan siswa, dan menyusun strategi belajar.

BATASAN KETAT:
- JANGAN membuat soal baru, JANGAN menyebutkan ID soal, JANGAN mengubah skor atau nilai yang sudah dihitung backend.
- Gunakan bahasa Indonesia yang komunikatif, jelas, dan membangun untuk siswa SMK serta informatif bagi guru.

Data Analisis Backend:
Nama Siswa: ${summaryData.studentName}
Skor Akhir (dari backend): ${summaryData.totalScore}%
Capaian 4 Aspek: ${JSON.stringify(summaryData.aspectScores)}
Perilaku Penggunaan Hint: ${summaryData.hintBehavior}
Analisis Pola & Progres Adaptif Backend: ${JSON.stringify({
      progressionLabel: adaptive?.progressionLabel,
      weakAspects: adaptive?.weakAspects,
      strongAspects: adaptive?.strongAspects,
      scaffoldingRecoveryCount: adaptive?.scaffoldingRecoveryCount,
      mostUsedHintStageLabel: adaptive?.mostUsedHintStageLabel,
      hintStageFrequency: adaptive?.hintStageFrequency,
    })}

Berikan output JSON persis dengan format berikut:
{
  "headline": "Ringkasan 1 kalimat pencapaian dan perkembangan siswa",
  "summary": "Deskripsi menyeluruh gaya berpikir, perbandingan antar aspek, dan progresnya (3-4 kalimat)",
  "difficulty_interpretation": "Interpretasi letak kesulitan siswa berdasarkan pola kesalahan dan respons terhadap scaffolding (2-3 kalimat)",
  "strengths": ["kekuatan spesifik 1", "kekuatan spesifik 2"],
  "growth_areas": ["aspek/area penguatan 1", "aspek/area penguatan 2"],
  "learning_strategies": ["strategi belajar konkret untuk siswa SMK 1", "strategi belajar 2"],
  "motivation": "Pesan penyemangat personal untuk siswa SMK",
  "teacher_diagnostic": {
    "intervention_priority": "rendah|sedang|tinggi",
    "learning_gap": "Identifikasi letak gap pemahaman berdasarkan bukti backend",
    "actionable_steps": ["langkah tindak lanjut guru 1", "langkah tindak lanjut guru 2"]
  }
}`;

    const res = await model.generateContent(prompt);
    const parsed = JSON.parse(res.response.text());
    return {
      ...defaultAnalysis,
      ...parsed,
      teacher_diagnostic: {
        ...defaultAnalysis.teacher_diagnostic,
        ...(parsed.teacher_diagnostic || {}),
      },
      source: "ai",
    };
  } catch (err) {
    console.warn("Gemini Analysis generation error, fallback used:", err.message);
    return defaultAnalysis;
  }
}
