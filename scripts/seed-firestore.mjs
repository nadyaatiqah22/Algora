// scripts/seed-firestore.mjs
import fs from "fs";
import path from "path";

const LOCAL_DB_PATH = path.join(process.cwd(), "database.json");

const sampleQuestions = [
  // Dekomposisi (Decomposition)
  {
    id: "q_decomp_1",
    title: "Mempersiapkan Pesta Ulang Tahun",
    body: "Kamu diminta menjadi ketua panitia pesta ulang tahun sekolah. Langkah pertama penerapan dekomposisi yang paling tepat untuk mengorganisir tugas besar ini adalah...",
    type: "mcq",
    aspect: "decomposition",
    points: 10,
    options: [
      { key: "A", text: "Langsung membeli kue tart dan balon ke toko" },
      { key: "B", text: "Memecah kepanitiaan menjadi divisi: konsumsi, dekorasi, acara, dan perlengkapan" },
      { key: "C", text: "Mengundang semua teman tanpa menghitung anggaran" },
      { key: "D", text: "Menunggu instruksi kepala sekolah di hari H" }
    ],
    answer_key: { correct: "B" },
    is_active: true,
  },
  {
    id: "q_decomp_2",
    title: "Komponen Dasar Komputer",
    body: "Sistem komputer terdiri dari hardware, software, dan brainware. Sebutkan singkatan hardware pemrosesan utama yang berfungsi sebagai 'otak' komputer!",
    type: "short_answer",
    aspect: "decomposition",
    points: 10,
    options: null,
    answer_key: { accepted: ["cpu", "processor", "prosesor"] },
    is_active: true,
  },
  {
    id: "q_decomp_3",
    title: "Dekomposisi Pembuatan Aplikasi Kasir",
    body: "Urutkan tahapan memecah modul program kasir sederhana dari persiapan hingga transaksi selesai:",
    type: "ordering",
    aspect: "decomposition",
    points: 10,
    options: [
      { key: "1", text: "Mendata daftar menu barang dan harga" },
      { key: "2", text: "Menginput barang yang dibeli pelanggan" },
      { key: "3", text: "Menghitung total harga belanjaan" },
      { key: "4", text: "Mencetak struk pembayaran" }
    ],
    answer_key: { order: ["1", "2", "3", "4"] },
    is_active: true,
  },

  // Pengenalan Pola (Pattern Recognition)
  {
    id: "q_pat_1",
    title: "Menebak Deret Angka Fibonacci",
    body: "Perhatikan barisan pola bilangan: 1, 1, 2, 3, 5, 8, ... Berapakah angka berikutnya?",
    type: "short_answer",
    aspect: "pattern_recognition",
    points: 10,
    options: null,
    answer_key: { accepted: ["13"] },
    is_active: true,
  },
  {
    id: "q_pat_2",
    title: "Pola Lampu Lalu Lintas Cerdas",
    body: "Sebuah perempatan mendeteksi antrean kendaraan: Utara 20 mobil, Timur 5 mobil, Selatan 2 mobil. Algoritma mengenali pola kepadatan untuk memberi durasi lampu hijau terlama pada arah...",
    type: "mcq",
    aspect: "pattern_recognition",
    points: 10,
    options: [
      { key: "A", text: "Selatan" },
      { key: "B", text: "Timur" },
      { key: "C", text: "Utara" },
      { key: "D", text: "Semua arah bersamaan" }
    ],
    answer_key: { correct: "C" },
    is_active: true,
  },
  {
    id: "q_pat_3",
    title: "Pola Kode Barang Gudang",
    body: "Kode rak gudang tersusun mengikuti pola: A10, B20, C30, D40, ... Kode rak yang muncul setelah D40 adalah...",
    type: "short_answer",
    aspect: "pattern_recognition",
    points: 10,
    options: null,
    answer_key: { accepted: ["e50"] },
    is_active: true,
  },

  // Abstraksi (Abstraction)
  {
    id: "q_abs_1",
    title: "Membaca Peta Jalur Kereta",
    body: "Peta rute kereta api hanya menampilkan stasiun dan persimpangan tanpa menggambar pohon, gedung, atau bentuk jalan raya. Karakteristik Computational Thinking ini merupakan contoh...",
    type: "mcq",
    aspect: "abstraction",
    points: 10,
    options: [
      { key: "A", text: "Abstraksi (menyaring informasi yang relevan saja)" },
      { key: "B", text: "Debugging" },
      { key: "C", text: "Pengulangan (Looping)" },
      { key: "D", text: "Dekomposisi acak" }
    ],
    answer_key: { correct: "A" },
    is_active: true,
  },
  {
    id: "q_abs_2",
    title: "Identitas Utama Rekening Bank",
    body: "Dalam sistem basis data nasabah perbankan, atribut yang paling penting dan unik untuk membedakan tiap nasabah tanpa ambigu adalah nomor...",
    type: "short_answer",
    aspect: "abstraction",
    points: 10,
    options: null,
    answer_key: { accepted: ["rekening", "nomor rekening", "ktp", "nik"] },
    is_active: true,
  },
  {
    id: "q_abs_3",
    title: "Menyaring Data Troubleshooting WiFi",
    body: "Seorang siswa melaporkan komputer lab tidak bisa mengakses internet. Dari daftar informasi berikut, data mana yang PALING esensial untuk langsung dicek oleh teknisi?",
    type: "mcq",
    aspect: "abstraction",
    points: 10,
    options: [
      { key: "A", text: "Warna casing monitor dan merek meja komputer" },
      { key: "B", text: "Status koneksi kabel LAN/WiFi, IP Address, dan Gateway" },
      { key: "C", text: "Jam istirahat sekolah dan jumlah siswa di kelas" },
      { key: "D", text: "Wallpaper desktop komputer" }
    ],
    answer_key: { correct: "B" },
    is_active: true,
  },

  // Berpikir Algoritmik (Algorithmic Thinking)
  {
    id: "q_algo_1",
    title: "Langkah Menyeduh Teh Manis Panas",
    body: "Urutkan instruksi langkah algoritma membuat teh manis:",
    type: "ordering",
    aspect: "algorithmic",
    points: 10,
    options: [
      { key: "1", text: "Rebus air hingga mendidih" },
      { key: "2", text: "Masukkan kantong teh dan gula ke dalam cangkir" },
      { key: "3", text: "Tuang air mendidih ke dalam cangkir" },
      { key: "4", text: "Aduk hingga gula larut dan warna teh keluar" }
    ],
    answer_key: { order: ["1", "2", "3", "4"] },
    is_active: true,
  },
  {
    id: "q_algo_2",
    title: "Percabangan Lampu Indikator Suhu Mesin",
    body: "Jika suhu mesin > 90°C, maka kipas menyala; jika tidak, kipas mati. Konsep struktur dasar algoritma yang diterapkan adalah...",
    type: "mcq",
    aspect: "algorithmic",
    points: 10,
    options: [
      { key: "A", text: "Perulangan (Loop)" },
      { key: "B", text: "Percabangan / Kondisional (Selection/Branching)" },
      { key: "C", text: "Variabel konstan" },
      { key: "D", text: "Array multidimensi" }
    ],
    answer_key: { correct: "B" },
    is_active: true,
  },
  {
    id: "q_algo_3",
    title: "Alur Koneksi Jaringan Komputer",
    body: "Urutkan langkah troubleshooting jaringan lokal hingga pengujian internet berhasil:",
    type: "ordering",
    aspect: "algorithmic",
    points: 10,
    options: [
      { key: "1", text: "Pastikan kabel UTP terpasang rapat ke port LAN" },
      { key: "2", text: "Periksa konfigurasi IP Address dan Subnet Mask" },
      { key: "3", text: "Lakukan uji koneksi ke router menggunakan perintah ping" },
      { key: "4", text: "Buka browser untuk memastikan akses halaman web berjalan" }
    ],
    answer_key: { order: ["1", "2", "3", "4"] },
    is_active: true,
  }
];

const seedData = {
  users: [],
  classes: [
    { id: "c_11tkj1", name: "11 TKJ 1" },
    { id: "c_11tkj2", name: "11 TKJ 2" },
    { id: "c_11tkj3", name: "11 TKJ 3" },
    { id: "c_11tkj4", name: "11 TKJ 4" },
    { id: "c_11tkj5", name: "11 TKJ 5" },
    { id: "c_11tkj6", name: "11 TKJ 6" }
  ],
  questions: sampleQuestions,
  rooms: [
    {
      id: "room_demo88",
      code: "DEMO88",
      title: "Latihan Berpikir Komputasional Semester 1",
      status: "open",
      question_count: 8,
      duration_minutes: 45,
      hints_enabled: true,
      max_hints_per_question: 5,
      adaptive_enabled: true,
      question_ids: sampleQuestions.map(q => q.id),
      created_at: new Date().toISOString()
    }
  ],
  attempts: [
    {
      id: "att_demo_1",
      room_id: "room_demo88",
      room_title: "Latihan Berpikir Komputasional Semester 1",
      student_name: "Aditya Pratama",
      student_absent: "1",
      class_name: "11 TKJ 1",
      status: "completed",
      total_score: 95,
      hint_behavior: "Mandiri",
      completed_at: new Date(Date.now() - 3600000).toISOString(),
      aspect_scores: {
        decomposition: { label: "Dekomposisi", percentage: 100, correct: 2, total: 2 },
        pattern_recognition: { label: "Pengenalan Pola", percentage: 100, correct: 2, total: 2 },
        abstraction: { label: "Abstraksi", percentage: 90, correct: 2, total: 2 },
        algorithmic: { label: "Berpikir Algoritmik", percentage: 90, correct: 2, total: 2 }
      },
      ai_analysis: {
        headline: "Performa Sangat Unggul dan Terstruktur",
        summary: "Aditya menunjukkan penguasaan computational thinking yang matang. Jarang memerlukan petunjuk dan langsung mengidentifikasi struktur masalah secara mandiri.",
        strengths: ["Dekomposisi sangat presisi", "Pemahaman alur algoritma kuat"],
        growth_areas: ["Tantang dengan problem berskala kompleks"],
        motivation: "Pertahankan ketelitian dan daya nalar analitismu yang luar biasa!"
      }
    },
    {
      id: "att_demo_2",
      room_id: "room_demo88",
      room_title: "Latihan Berpikir Komputasional Semester 1",
      student_name: "Bella Safira",
      student_absent: "4",
      class_name: "11 TKJ 1",
      status: "completed",
      total_score: 80,
      hint_behavior: "Produktif",
      completed_at: new Date(Date.now() - 1800000).toISOString(),
      aspect_scores: {
        decomposition: { label: "Dekomposisi", percentage: 80, correct: 2, total: 2 },
        pattern_recognition: { label: "Pengenalan Pola", percentage: 80, correct: 2, total: 2 },
        abstraction: { label: "Abstraksi", percentage: 70, correct: 1, total: 2 },
        algorithmic: { label: "Berpikir Algoritmik", percentage: 90, correct: 2, total: 2 }
      },
      ai_analysis: {
        headline: "Pemanfaatan Bantuan yang Terarah",
        summary: "Bella aktif menggunakan scaffolding AI untuk memverifikasi langkah berpikir sebelum mengambil keputusan final.",
        strengths: ["Tekun mencari analogi pendukung", "Pola logika runtut"],
        growth_areas: ["Perdalam pemilahan informasi esensial (abstraksi)"],
        motivation: "Luar biasa! Keinginan belajar dan mencari bantuan yang tepat adalah kunci kemajuan."
      }
    }
  ],
  attempt_questions: [],
  hint_logs: []
};

fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(seedData, null, 2));
console.log("Firestore & Local Store Seeder Selesai! Bank Soal dan Room DEMO88 siap digunakan.");
