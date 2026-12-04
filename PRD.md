\# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# ALGORA — Adaptive Computational Thinking Assessment Platform
**Nama Produk:** ALGORA  
**Pengembang:** Nadya Atiqah Adha  
**Program Studi:** Pendidikan Teknologi Informasi  
**Institusi:** Universitas Negeri Surabaya  
**Teknologi:** Next.js 15, React 19, Tailwind CSS v4, Firebase / Cloud Firestore, Google Gemini AI

---

## DAFTAR ISI
1. Tujuan dan Konsep Produk
2. Peran Pengguna dan Proteksi Akses
3. Alur Utama Sistem dan Kebutuhan Fungsional
4. Adaptive Learning Engine
5. Rubrik Penilaian
6. Integrasi dan Batasan Gemini AI
7. Skema Data dan Endpoint API

---

# 1. Tujuan dan Konsep Produk

## 1.1 Deskripsi Produk
**ALGORA** merupakan platform asesmen *Computational Thinking* (CT) adaptif yang dirancang untuk siswa SMP, SMA, dan SMK melalui empat aspek utama Berpikir Komputasional:
1. **Dekomposisi** (`decomposition`)
2. **Pengenalan Pola** (`pattern_recognition`)
3. **Abstraksi** (`abstraction`)
4. **Berpikir Algoritmik** (`algorithmic`)
Berbeda dengan kuis statis maupun sistem asesmen yang menggunakan pengelompokan tingkat kesulitan mudah, sedang, dan sulit, ALGORA tidak menggunakan level kesulitan soal.
Pemilihan soal sepenuhnya dikendalikan oleh backend berdasarkan pola jawaban, frekuensi kesalahan pada setiap aspek, serta respons siswa terhadap 5-Step AI Scaffolding.
Pendekatan ini bertujuan membantu siswa memahami letak kekeliruannya dan secara bertahap mengembangkan kemandirian dalam menyelesaikan permasalahan.

## 1.2 Konsep Utama Sistem
ALGORA mengintegrasikan tiga mekanisme utama:
- **Adaptive Learning Engine:** Menganalisis pola kesulitan siswa dan menentukan aspek yang perlu diperkuat melalui pemilihan soal berikutnya.
- **5-Step AI Scaffolding:** Memberikan bantuan bertahap ketika siswa mengalami kesulitan dalam menjawab soal.
- **Diagnostic Intervention:** Menyediakan informasi perkembangan dan rekomendasi intervensi pembelajaran bagi guru berdasarkan hasil asesmen.

---

# 2. Peran Pengguna dan Proteksi Akses
ALGORA memiliki dua peran pengguna utama, yaitu siswa dan guru.

| Peran | Akses Rute | Autentikasi |
|---    |---         |---          |
| **Siswa** | `/`, `/play/[attemptId]`, `/result/[attemptId]` | Tanpa akun. Identitas menggunakan kombinasi `class_name`, `student_absent`, dan `student_name`, serta cookie `ct_attempt`. |
| **Guru**  | `/teacher/login`, `/teacher/*`, `/api/teacher/*` | Login akun tunggal (Username + Password eksak dari `.env` server) melalui `POST /api/auth/teacher` dengan pembatasan percobaan gagal (*rate limit*). Seluruh rute `/teacher/*` (kecuali `/teacher/login`) serta `/api/teacher/*` (kecuali `GET /api/teacher/classes` untuk dropdown beranda siswa) diproteksi `middleware.js` memakai signed `HttpOnly` cookie `algora_teacher_session` (HMAC-SHA256). |

---

# 3. Alur Utama Sistem dan Kebutuhan Fungsional

## 3.1 Alur Pengerjaan Siswa
### A. Masuk ke Room
**Rute:** `/`  
**Endpoint:** `POST /api/room/join`
Siswa memulai asesmen melalui halaman utama ALGORA dengan mekanisme berikut:
1. Navbar menyediakan modal informasi yang terdiri atas:
   - Tentang ALGORA.
   - Fitur.
   - Panduan.
   - FAQ.
2. Siswa mengisi formulir identitas yang meliputi:
   - Kode Room.
   - Nama Lengkap.
   - Kelas, yang diperoleh secara dinamis dari `/api/teacher/classes`.
   - Nomor Absen.
3. Sistem melakukan validasi identitas dan anti-duplikasi:
   - Nomor absen yang sama pada kelas dan room yang sama ditolak apabila digunakan dengan nama berbeda.
   - Apabila nama dan identitas sesuai, sistem memeriksa riwayat sesi sebelumnya.
4. Sistem menyediakan fitur **Auto-Resume**:
   - Sesi yang masih aktif diarahkan ke `/play/[attemptId]`.
   - Sesi yang telah selesai diarahkan ke `/result/[attemptId]`.

### B. Pengerjaan Soal
**Rute:** `/play/[attemptId]`  
**Endpoint:** `GET/POST /api/play`
ALGORA menyediakan tiga tipe soal:

| Tipe Soal | Kode | Deskripsi |
|---        |---   |---        |
| Pilihan Ganda | `mcq` | Siswa memilih satu jawaban dari beberapa opsi yang tersedia. |
| Mengurutkan Langkah | `ordering` | Siswa menyusun langkah-langkah penyelesaian berdasarkan urutan yang benar. |
| Isian Singkat | `short_answer` | Siswa mengisi jawaban berdasarkan kata kunci yang diterima sistem. |

Mekanisme tambahan:
- Opsi pilihan ganda dan urutan awal soal ordering diacak secara deterministik berdasarkan attempt menggunakan `lib/randomizer.js`.
- Kunci jawaban diisolasi dalam `attempt_questions.question_snapshot` dan tidak dikirimkan ke browser siswa.
- Timer berjalan secara real-time berdasarkan konfigurasi room.
- Apabila waktu habis atau room ditutup oleh guru, sesi otomatis difinalisasi.

### C. AI Scaffolding dan Kesempatan Pengerjaan Kembali
**Endpoint:**
- `POST /api/play`
- `POST /api/ai/hint`
Ketika fitur petunjuk (`hints_enabled`) aktif dan siswa memberikan jawaban salah pada percobaan pertama (`submission_attempts === 0`), sistem tidak langsung memindahkan siswa ke soal berikutnya.
Sebaliknya, sistem menjalankan mekanisme *guided retry* dengan ketentuan:
1. Sistem mendeteksi jawaban salah pada percobaan pertama.
2. Sistem membuka tahap scaffolding berikutnya.
3. Siswa memperoleh satu kesempatan untuk memperbaiki jawabannya.
4. Pada percobaan kedua, atau ketika jawaban benar, soal difinalisasi (`is_answered: true`).
5. Sistem mencatat apakah siswa berhasil memperbaiki jawabannya setelah memperoleh bantuan melalui `recovered_after_scaffolding`.

### D. Hasil dan Evaluasi Progres
**Rute:** `/result/[attemptId]`
Setelah seluruh soal selesai dikerjakan, sistem melakukan penyimpanan hasil secara langsung agar siswa tidak perlu menunggu proses analisis AI.
Halaman hasil menyediakan:
- Skor total dalam rentang 0–100.
- Gaya penggunaan petunjuk.
- Capaian dan status perkembangan empat aspek CT.
- Interpretasi letak kesulitan siswa.
- Rekomendasi strategi belajar.

**Sinkronisasi hasil:**
Halaman hasil melakukan *auto-polling* setiap 2,5 detik dengan animasi *skeleton loading* hingga analisis AI yang berjalan di latar belakang selesai diproses.

---

## 3.2 Portal Guru
**Rute utama:** `/teacher/*`
Portal guru menyediakan fasilitas pengelolaan asesmen, pemantauan perkembangan siswa, dan diagnostik intervensi.

### A. Dashboard Analitik
**Rute:** `/teacher/dashboard`
Dashboard melakukan *auto-refresh* setiap 10 detik dan menyediakan informasi berikut:
**1. Empat KPI Utama**
Menampilkan indikator utama aktivitas dan hasil asesmen.
**2. Distribusi Status Siswa**
| Kategori           | Kriteria Skor 
|---                 |---
| Baik               | ≥ 80 
| Cukup              | 70–79 
| Perlu Diperhatikan | < 70 
**3. Rata-Rata Empat Pilar CT**
Menampilkan capaian rata-rata siswa pada aspek:
- Dekomposisi.
- Pengenalan Pola.
- Abstraksi.
- Berpikir Algoritmik.
**4. Analisis dan Intervensi**
Dashboard juga menyediakan:
- Daftar siswa yang membutuhkan intervensi.
- Pola Kesulitan dan Penguatan Aspek.
- Frekuensi penggunaan setiap tahapan AI Scaffolding (1–5).
- Jumlah siswa yang berhasil memperbaiki jawaban setelah memperoleh scaffolding.

### B. Manajemen Room Latihan
**Rute:**
- `/teacher/rooms`
- `/teacher/rooms/create`
- `/teacher/rooms/[id]`
Guru dapat melakukan pengelolaan room dengan fasilitas:
- Membuat room menggunakan kode unik.
- Mengatur target jumlah soal.
- Mengatur durasi pengerjaan.
- Mengaktifkan atau menonaktifkan mode adaptif.
- Mengaktifkan atau menonaktifkan scaffolding.
- Memilih kumpulan soal yang digunakan.

Guru juga dapat:
- Mengubah status room (`open`, `draft`, `closed`).
- Memantau peserta.
- Menghapus attempt siswa dari room melalui `DELETE /api/teacher/attempts/[id]`.
- Mengekspor rekapitulasi nilai dalam format CSV UTF-8 BOM melalui `GET /api/teacher/export/[roomId]`.

### C. Detail Pengerjaan Siswa
**Rute:** `/teacher/attempts/[id]`
Halaman detail pengerjaan menampilkan:
- Profil kemampuan empat aspek CT.
- Aspek prioritas penguatan.
- Frekuensi penggunaan hint tahap 1–5.
- Interpretasi hasil oleh Gemini AI.
- Diagnostik intervensi guru.
- Riwayat pengerjaan setiap soal.
- Badge *Berhasil Setelah Scaffolding*.
- Alasan pemilihan soal (`selection_reason`).

### D. Bank Soal CT
**Rute:** `/teacher/questions`
Fitur bank soal mendukung tiga tipe soal:
- Pilihan Ganda (`mcq`).
- Mengurutkan Langkah (`ordering`).
- Isian Singkat (`short_answer`).

Fitur pengelolaan meliputi:
- Menambahkan soal.
- Melihat detail soal secara *read-only*.
- Menghapus soal.

**Batasan pengelolaan soal:**
- Tidak tersedia fitur edit soal.
- Tidak terdapat pengelompokan berdasarkan level kesulitan.

Modal detail soal menampilkan:
- Narasi lengkap soal.
- Konfigurasi opsi jawaban.
- Kunci jawaban yang benar.
- `cached_hints` untuk lima tahapan scaffolding.
Setiap soal baru yang disimpan secara otomatis memicu proses pembuatan dan penyimpanan `cached_hints` pada dokumen soal.

### E. Manajemen Kelas
**Rute:** `/teacher/classes`
Menyediakan operasi CRUD kelas dengan fitur:
- Validasi duplikasi nama kelas.
- Sinkronisasi perubahan nama kelas terhadap data siswa.
- Sinkronisasi perubahan nama kelas terhadap data attempt.

### F. Riwayat Peserta Didik
**Rute:** `/teacher/students`
Modul ini mengagregasi riwayat pengerjaan siswa dari berbagai room.
Informasi yang ditampilkan:
- Rata-rata capaian setiap aspek.
- Status perkembangan.
- Aspek yang menjadi fokus penguatan.
- Riwayat pengerjaan lintas room.
Guru dapat menghapus seluruh riwayat siswa maupun attempt secara individual.

---

# 4. Adaptive Learning Engine

**File:** `lib/adaptive.js`
ALGORA menggunakan mekanisme pemilihan soal adaptif berbasis analisis pola kesulitan siswa (*Pattern-Based Adaptive Learning*).
Sistem tidak menggunakan level kesulitan soal, melainkan mengutamakan kondisi dan perkembangan kemampuan siswa pada setiap aspek Berpikir Komputasional.

## 4.1 Analisis Pola Kesulitan
**Fungsi:** `analyzeStudentPattern`
Backend menganalisis seluruh `attempt_questions` yang telah dijawab secara kronologis beserta data `hint_logs` pada empat aspek CT.

### A. Metrik Analisis Per Aspek
| Metrik | Keterangan |
|---     |---         | 
| `answered` | Jumlah soal yang telah dijawab. |
| `correct` | Jumlah jawaban benar. |
| `errors` | Jumlah kesalahan jawaban. |
| `errorRate` | Persentase kesalahan. |
| `accuracyRate` | Persentase ketepatan jawaban. |
| `consecutiveErrors` | Jumlah kesalahan secara beruntun. |
| `totalHints` | Total penggunaan petunjuk. |
| `avgHints` | Rata-rata penggunaan petunjuk. |
| `independentSuccesses` | Jumlah keberhasilan tanpa bantuan. |
| `recoveredAfterScaffolding` | Jumlah keberhasilan setelah memperoleh scaffolding. |
| `independenceImproved` | Indikator peningkatan kemandirian siswa. |

### B. Klasifikasi Tren Aspek
Sistem mengelompokkan perkembangan siswa ke dalam lima kategori:
| Kategori | Kode | Kriteria |
|---       |---   |---       |
| Kesulitan Berulang | `struggling` | Mengalami ≥ 2 kesalahan beruntun atau ≥ 2 kesalahan dengan jawaban terakhir salah. |
| Perlu Penguatan | `needs_reinforcement` | Jawaban terakhir salah atau `errorRate >= 50%`. |
| Berkembang Positif | `recovering` | Berhasil memperbaiki jawaban setelah scaffolding atau menunjukkan penurunan penggunaan hint. |
| Menguasai Secara Mandiri | `proficient` | Memiliki akurasi tanpa kesalahan dengan penggunaan hint minimal. |
| Belum Diuji | `untested` | Belum memiliki data pengerjaan pada aspek terkait. |

## 4.2 Logika Pemilihan Soal
**Fungsi:** `selectNextQuestion`
Pemilihan soal berikutnya dilakukan melalui tahapan berikut.
### 1. Anti-Duplikasi Soal
Seluruh `question_id` yang telah diberikan pada attempt siswa dikeluarkan dari kandidat pool.
Dengan demikian, sistem tidak memberikan soal yang sama lebih dari satu kali dalam attempt yang sama.
### 2. Mode Non-Adaptif
Apabila:
```javascript
adaptive_enabled === false
```
Sistem memilih soal secara acak dari sisa pool menggunakan PRNG deterministik.
### 3. Mode Adaptif Berbasis Pola
Apabila mode adaptif aktif, sistem menentukan prioritas pemilihan soal berdasarkan kondisi siswa.
Ketentuan pemilihan meliputi:
- Aspek yang belum pernah diuji memperoleh prioritas diagnostik awal.
- Aspek dengan tingkat kesalahan tinggi memperoleh prioritas penguatan.
- Aspek dengan kesalahan beruntun memperoleh prioritas lebih tinggi.
- Aspek dengan jawaban terakhir salah memperoleh prioritas penguatan.
- Aspek dengan ketergantungan hint (≥ 3) memperoleh prioritas penguatan.
- Aspek yang menunjukkan perkembangan positif (`recovering`) diturunkan prioritasnya.
- Aspek yang telah dikuasai secara mandiri (`proficient`) diturunkan prioritasnya.
### 4. Progres Seimbang (Anti-Monopoli)
Sistem menerapkan mekanisme keseimbangan distribusi soal antar-aspek.
Apabila satu aspek telah muncul ≥ 2 kali berturut-turut pada bagian akhir riwayat pengerjaan, sementara masih terdapat aspek lain yang belum diuji atau membutuhkan penguatan, prioritas aspek tersebut diturunkan sebesar `-55`.
Mekanisme ini bertujuan agar siswa tetap memperoleh evaluasi pada berbagai aspek Berpikir Komputasional dan tidak hanya terfokus pada satu aspek.

---

# 5. Rubrik Penilaian

**File:** `lib/scoring.js` dan `app/api/play/route.js`
Penilaian ALGORA dilakukan oleh backend berdasarkan kesesuaian jawaban siswa dengan kunci jawaban yang telah ditentukan.

## 5.1 Validasi Jawaban
**Fungsi:** `checkAnswer`
| Tipe Soal | Mekanisme Penilaian |
|---        |---                  |
| `mcq` | Mencocokkan key pilihan dengan `answer_key.correct` tanpa membedakan huruf besar dan kecil (*case-insensitive*). |
| `ordering` | Membandingkan urutan array jawaban siswa dengan `answer_key.order`. Urutan harus sama persis. |
| `short_answer` | Melakukan pencocokan jawaban secara *exact match*, tanpa membedakan huruf besar dan kecil serta mengabaikan spasi di awal dan akhir, terhadap salah satu item dalam `answer_key.accepted`. |

## 5.2 Skor Butir dan Penalti Hint
**Fungsi:** `calculateQuestionScore`
Ketentuan penilaian:
- Jawaban salah mendapatkan skor `0`.
- Jawaban benar mendapatkan skor berdasarkan bobot dasar setelah dikurangi penalti penggunaan hint.
- Bobot default soal adalah `10`.
- Setiap tahap hint yang dibuka memberikan penalti sebesar **5%**.

Rumus perhitungan:
\[
S = \text{round}\left(
P \times \max(0,1-H \times 0.05) \times 10
\right)/10
\]

Keterangan:
- \(S\) = Skor akhir butir soal.
- \(P\) = Skor dasar soal (`basePoints`).
- \(H\) = Jumlah hint yang digunakan (`hintsUsed`).
- \(0.05\) = Besaran penalti per tahap hint.

## 5.3 Normalisasi Nilai Akhir
Nilai akhir dinormalisasi ke rentang 0–100.
\[
\text{total\_score} =
\text{round}\left(
\frac{\sum \text{final\_score}}
{\sum \text{points soal terjawab}}
\times 100
\right)
\]

Dengan mekanisme normalisasi ini, skor maksimal tetap 100 terlepas dari jumlah soal dalam room, misalnya 4, 8, 12, atau 40 soal.

## 5.4 Kategori Perilaku Penggunaan Hint
**Fungsi:** `categorizeHintBehavior`
Kategorisasi perilaku penggunaan petunjuk ditentukan berdasarkan total dan rata-rata penggunaan hint.
| Kategori       | Kriteria 
|---             |---
| Mandiri        | `totalHintsUsed === 0` atau `avg <= 1.0` 
| Produktif      | `1.0 < avg <= 2.5` 
| Moderat        | `2.5 < avg <= 4.0` 
| Ketergantungan | `avg > 4.0` 

---

# 6. Integrasi dan Batasan Gemini AI

**File:** `lib/gemini.js`
Integrasi Google Gemini AI dalam ALGORA memiliki batasan peran yang jelas. Backend tetap menjadi pengendali utama seluruh proses asesmen, sedangkan Gemini berfungsi sebagai penyedia bantuan pembelajaran dan interpretasi hasil.

## 6.1 Pembagian Tanggung Jawab
| Peran Backend ALGORA | Peran Gemini AI |
|---                   |---              |
| Menghitung kebenaran jawaban. | Menghasilkan 5-Step AI Scaffolding. |
| Menghitung penalti penggunaan hint. | Menyediakan petunjuk secara bertahap dan komunikatif bagi siswa SMK. |
| Menentukan skor akhir. | Memberikan bantuan tanpa membocorkan opsi atau kunci jawaban mentah. |
| Menganalisis pola kesalahan siswa. | Menginterpretasikan ringkasan analisis backend. |
| Mengidentifikasi aspek yang lemah. | Menghasilkan `difficulty_interpretation`, `learning_strategies`, dan `teacher_diagnostic`. |
| Memilih ID soal berikutnya dari database. | Tidak memiliki kewenangan untuk menentukan soal berikutnya. |

## 6.2 Tahapan AI Scaffolding
Gemini menghasilkan lima tahapan bantuan pembelajaran:
| Tahap | Nama | Fungsi |
|---|---|---|
| 1 | Pemantik | Mengarahkan pemikiran siswa melalui pertanyaan pemantik. |
| 2 | Konsep | Memperkuat pemahaman konsep yang relevan. |
| 3 | Struktur | Membantu siswa menyusun kerangka penyelesaian. |
| 4 | Contoh | Memberikan contoh atau analogi dengan konteks berbeda. |
| 5 | Solusi Lengkap | Memberikan penjelasan penyelesaian secara menyeluruh. |
Petunjuk disampaikan dengan bahasa yang komunikatif dan disesuaikan dengan konteks pembelajaran siswa SMK.

## 6.3 Batasan Kewenangan Gemini AI
Gemini AI tidak diperbolehkan untuk:
1. Membuat soal baru secara langsung selama proses asesmen.
2. Menentukan ID soal yang akan diberikan kepada siswa.
3. Mengubah kunci jawaban.
4. Menetapkan skor asesmen.
5. Mengambil alih mekanisme pemilihan soal adaptif.
Seluruh keputusan terkait pemilihan soal, validasi jawaban, dan perhitungan skor tetap berada di bawah kendali backend ALGORA.

## 6.4 Mekanisme Fallback AI
Apabila `GEMINI_API_KEY` belum dikonfigurasi atau terjadi gangguan API, sistem menggunakan mekanisme fallback statis.
Implementasi fallback tersedia melalui:
- `CT_FALLBACK_HINTS`
- `defaultAnalysis`
Analisis default menggunakan data backend sehingga proses asesmen tetap dapat berjalan tanpa ketergantungan penuh pada ketersediaan layanan Gemini AI.

---

# 7. Skema Data dan Endpoint API

## 7.1 Koleksi Database
**File:** `lib/firebase-admin.js`
ALGORA menggunakan abstraksi `dbService` yang mendukung Cloud Firestore dan penyimpanan lokal melalui `database.json`.
### A. Koleksi Utama
- `users`: Data akun guru.
- `classes`: Data kelas atau rombongan belajar.
- `students`: Referensi identitas siswa.
### B. Koleksi Bank Soal
**Koleksi:** `questions`
Field utama:
- `id`
- `title`
- `body`
- `type`
- `aspect`
- `points`
- `options`
- `answer_key`
- `cached_hints`
- `is_active`
### C. Koleksi Room
**Koleksi:** `rooms`
Field utama:
- `id`
- `code`
- `title`
- `status`
- `question_count`
- `duration_minutes`
- `hints_enabled`
- `max_hints_per_question`
- `adaptive_enabled`
- `allow_back`
- `question_ids`
### D. Koleksi Attempt
**Koleksi:** `attempts`
Menyimpan informasi identitas siswa dan room, status pengerjaan, hasil asesmen, serta analisis perkembangan.
Field utama:
- Identitas siswa dan room.
- `status`
- `total_score`
- `hint_behavior`
- `aspect_scores`
- `adaptive_profile`
- `ai_analysis`
- `started_at`
- `completed_at`
### E. Koleksi Detail Attempt
**Koleksi:** `attempt_questions`
Field utama:
- `attempt_id`
- `question_id`
- `position`
- `question_snapshot`
- `aspect`
- `points`
- `selection_reason`
- `adaptation_meta`
- `submission_attempts`
- `initial_answer`
- `initial_is_correct`
- `had_error_before_retry`
- `recovered_after_scaffolding`
- `student_answer`
- `is_correct`
- `final_score`
- `hints_opened`
- `is_answered`
### F. Koleksi Riwayat Hint
**Koleksi:** `hint_logs`
Field utama:
- `attempt_id`
- `question_id`
- `step`
- `trigger`
- `created_at`

---

## 7.2 Daftar API Endpoints
| Endpoint | Method      | Fungsi |
|---       |---          |---     |
| `/api/room/join` | `POST` | Memvalidasi identitas dan room, melanjutkan sesi sebelumnya atau membuat attempt baru beserta soal awal. |
| `/api/play` | `GET`, `POST` | Mengambil soal aktif dan hint tersimpan, memproses jawaban, menjalankan guided retry, memilih soal adaptif, serta memfinalisasi sesi. |
| `/api/ai/hint` | `POST` | Mengambil atau menghasilkan 5-Step AI Scaffolding menggunakan `cached_hints` dan mencatat `hint_logs`. |
| `/api/auth/teacher` | `POST`, `DELETE` | Autentikasi akun tunggal guru (pencocokan eksak username & password server-side + *rate limit*) dan hapus signed cookie sesi `algora_teacher_session`. |
| `/api/teacher/data` | `GET` | Mengambil data dashboard guru yang meliputi `rooms`, `questions`, `attempts`, `classes`, `attemptQuestions`, dan `hintLogs`. |
| `/api/teacher/rooms` | `GET`, `POST`, `PATCH`, `DELETE` | Mengelola room latihan serta perubahan status buka dan tutup room. |
| `/api/teacher/rooms/[id]` | `GET` | Mengambil detail room dan daftar attempt peserta. |
| `/api/teacher/attempts/[id]` | `GET`, `DELETE` | Mengambil detail attempt dan `adaptiveProfile`, termasuk fallback *on-the-fly*, serta menghapus attempt secara cascade. |
| `/api/teacher/questions` | `GET`, `POST`, `DELETE` | Mengambil daftar soal, menyimpan soal baru beserta auto-generate `cached_hints`, dan menghapus dokumen soal. |
| `/api/teacher/classes` | `GET`, `POST`, `PUT`, `DELETE` | Mengelola CRUD kelas dan sinkronisasi nama kelas. |
| `/api/teacher/students` | `GET`, `DELETE` | Mengambil rekapitulasi riwayat siswa lintas room dan menghapus riwayat siswa. |
| `/api/teacher/export/[roomId]` | `GET` | Mengunduh rekapitulasi nilai dalam format CSV UTF-8 BOM. |

**Catatan:** Penghapusan dokumen soal tidak menghapus riwayat `attempt_questions` dan `hint_logs` siswa sebelumnya. Riwayat tersebut tetap terjaga melalui `question_snapshot`.

---

## Penutup
Dokumen Product Requirements Document (PRD) ini menjadi acuan spesifikasi pengembangan ALGORA, meliputi konsep produk, peran pengguna, alur fungsional, mekanisme pembelajaran adaptif, rubrik penilaian, integrasi AI, struktur database, dan API endpoints.
Seluruh mekanisme asesmen dikendalikan oleh backend ALGORA, sedangkan Gemini AI berperan sebagai pendukung proses scaffolding dan interpretasi hasil.

---

**Dikembangkan oleh**
Nadya Atiqah Adha
Pendidikan Teknologi Informasi  
Fakultas Teknik  
Universitas Negeri Surabaya
