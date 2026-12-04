# Dokumentasi Teknis ALGORA

Dokumen ini menjelaskan perilaku aplikasi berdasarkan implementasi source saat ini. Project adalah aplikasi Next.js App Router untuk asesmen Computational Thinking (CT), dengan portal siswa/guru, Firestore atau fallback `database.json`, mesin adaptif berbasis aturan, dan integrasi Gemini opsional.

## Isi

- [1. Arsitektur dan rute](#1-arsitektur-dan-rute)
- [2. Alur siswa](#2-alur-siswa)
- [3. Mesin adaptif dan profil siswa](#3-mesin-adaptif-dan-profil-siswa)
- [4. AI Scaffolding dan batas prompt](#4-ai-scaffolding-dan-batas-prompt)
- [5. Analisis AI dan profil/diagnostik guru](#5-analisis-ai-dan-profildiagnostik-guru)
- [6. Endpoint API](#6-endpoint-api)
- [7. Penyimpanan dan data utama](#7-penyimpanan-dan-data-utama)
- [8. Konfigurasi dan pengujian tanpa kuota Gemini](#8-konfigurasi-dan-pengujian-tanpa-kuota-gemini)
- [9. Batasan implementasi yang perlu diketahui](#9-batasan-implementasi-yang-perlu-diketahui)

## 1. Arsitektur dan rute

- `app/` berisi halaman dan API route Next.js; komponen antarmuka berada di `components/`.
- `lib/firebase-admin.js` menyediakan akses data server melalui Firestore Admin atau penyimpanan lokal `database.json`.
- `lib/adaptive.js` menghitung pola performa CT dan memilih aspek/soal berikutnya secara deterministik berbasis aturan (dengan PRNG seeded untuk pilihan seri/pengacakan).
- `lib/scoring.js` memeriksa jawaban dan skor; `lib/gemini.js` berisi generator hint dan interpretasi asesmen.
- Empat aspek CT: `decomposition`, `pattern_recognition`, `abstraction`, `algorithmic`.

Halaman utama: `/`, `/play/[attemptId]`, `/result/[attemptId]`, dan portal guru `/teacher/*`. Middleware melindungi rute guru. Data server diakses melalui `/api/room/join`, `/api/play`, `/api/ai/hint`, serta endpoint `/api/teacher/*`.

## 2. Alur siswa

1. Siswa mengisi kode room, nama, kelas, dan nomor absen. `POST /api/room/join` memvalidasi kelengkapan, room terbuka, dan bentrok nomor absen dalam kelas. Peserta yang sama dapat melanjutkan attempt yang sudah ada.
2. Untuk peserta baru, backend membuat/mencocokkan profil identitas siswa, membuat attempt, memilih soal pertama dari kumpulan soal room, mengacak opsi/item dengan seed attempt, lalu menyimpan snapshot soal pada `attempt_questions`.
3. Halaman bermain memuat status dan soal aktif melalui `GET /api/play?attemptId=...`. Snapshot memisahkan soal attempt dari perubahan bank soal selanjutnya.
4. `POST /api/play` memeriksa jawaban memakai `answer_key` snapshot. Jawaban pertama yang salah, jika hint aktif, membuka tahap scaffolding berikutnya dan memberi kesempatan menjawab ulang. Jika benar atau percobaan setelah hint selesai, backend menghitung nilai, menyimpan hasil, dan memilih soal berikutnya.
5. Sesi selesai ketika target jumlah soal tercapai, soal room habis, waktu habis, atau guru menutup room. Nilai dan profil deterministik difinalisasi; interpretasi Gemini diminta pada akhir sesi (dalam beberapa jalur secara background).
6. Hasil disajikan di `/result/[attemptId]`, sementara guru dapat melihat ringkasan room, hasil dan rincian attempt.

### Penilaian

Pengecekan jawaban dan skor adalah logika backend di `lib/scoring.js`, bukan Gemini. Untuk penggunaan hint, skor soal dikurangi 5% dari poin dasar per hint, dengan batas penalti 50%; skor tidak turun di bawah nol. Nilai persentase akhir dihitung dari poin yang diperoleh dibanding poin maksimum soal yang terjawab.

## 3. Mesin adaptif dan profil siswa

Profil performa **tidak ditentukan Gemini**. `analyzeStudentPattern()` di `lib/adaptive.js` mengolah attempt_questions yang sudah dijawab, urutan posisi, aspek, benar/salah, percobaan ulang, hint yang dibuka, pemulihan setelah hint, dan log penggunaan hint. Analisis ini dipakai saat memilih soal dan disimpan sebagai `adaptive_profile`.

Untuk tiap aspek, profil memuat jumlah dijawab/benar/salah, akurasi, error rate, persentase skor, kesalahan beruntun di akhir urutan, rata-rata/jumlah/tahap hint, keberhasilan mandiri, pemulihan setelah scaffolding, tren dan status. Tren ditentukan dengan aturan:

- `struggling`: minimal dua kesalahan berturut-turut atau beberapa kesalahan dengan jawaban terakhir salah.
- `needs_reinforcement`: jawaban terakhir salah atau error rate minimal 50%.
- `recovering`: ada pemulihan setelah bantuan, peningkatan kemandirian, atau jawaban benar dengan rata-rata hint tinggi.
- `proficient`: kondisi lain setelah aspek memiliki data; aspek tanpa jawaban berstatus `untested`.

Aspek lemah diurutkan memakai kesalahan, kesalahan beruntun, error rate dan kesalahan saat retry. Aspek kuat harus punya jawaban, tidak ada kesalahan, serta keberhasilan mandiri atau akurasi minimal 80%. `progressionLabel` merangkum kondisi lintas aspek: fokus penguatan, multi-aspek, berkembang dengan scaffolding, atau stabil/mandiri.

### Pemilihan soal adaptif

`selectNextQuestion()` membuang ID soal yang pernah dipakai. Jika `adaptive_enabled === false`, soal dipilih acak dari pool. Jika aktif, backend menghitung `reinforcementPriority` per aspek dengan komponen kesalahan, kesalahan beruntun, error rate dan rata-rata hint; hasil benar dengan banyak hint juga menaikkan prioritas latihan kemandirian. Tren pulih/proficient mengurangi prioritas. Aspek belum diuji mendapat prioritas diagnostik, dan streak aspek yang sama ditekan agar asesmen tidak terpaku pada satu aspek. Aspek prioritas tertinggi dipilih; seri diacak memakai PRNG seeded. Soal dalam aspek tersebut kemudian dipilih.

Tidak ada klasifikasi tingkat kesulitan mudah/sedang/sulit dalam mesin ini. Adaptasi bekerja pada aspek CT dan riwayat respons. Metadata seperti `selection_reason`, tren, prioritas dan riwayat disimpan untuk audit tampilan guru.

## 4. AI Scaffolding dan batas prompt

Fungsi `generateHints()` di `lib/gemini.js` membuat satu paket berisi lima hint untuk satu soal bank yang sudah ada. Gemini dipanggil hanya jika `GEMINI_API_KEY` terpasang dan hint soal belum tercache/lengkap. Hasil disimpan sebagai `questions.cached_hints`, sehingga penggunaan berikutnya tidak perlu meminta Gemini lagi. Jika key tidak ada, respons gagal, JSON invalid, atau hasil bukan lima hint, sistem memakai `CT_FALLBACK_HINTS` statis per aspek.

Lima tahap: (1) pemantik, (2) konsep CT, (3) struktur berpikir, (4) contoh/analogi konteks lain, (5) solusi lengkap berupa alur penalaran. Prompt meminta Bahasa Indonesia yang komunikatif untuk siswa SMK, maksimal tiga kalimat per tahap. Tahap 1–4 dilarang membocorkan jawaban; tahap 5 tidak boleh menyebut huruf opsi atau menyalin jawaban final mentah. Model menerima aspek, judul, isi, tipe, opsi/item, dan `answer_key`; instruksi secara eksplisit menyatakan kunci hanya untuk memvalidasi arah bimbingan dan tidak boleh dibocorkan. Prompt juga melarang membuat soal baru atau mengubah isi soal.

`POST /api/ai/hint` mengambil atau membuat cached hints, mengembalikan tahap sampai `requestedStep`, mencatat `hint_logs`, dan menaikkan `total_hints_used`. `POST /api/play` juga dapat meminta paket hint saat jawaban pertama salah; hanya tahap berikutnya yang dikirim ke siswa. Limit tahap per soal diambil dari pengaturan room (`max_hints_per_question`, fallback 5). Batas ini membatasi tahap yang dibuka, bukan menambah biaya per tahap: pembuatan Gemini menghasilkan paket lima tahap sekali lalu dicache.

## 5. Analisis AI dan profil/diagnostik guru

Saat attempt selesai, backend lebih dulu menghitung nilai, skor per aspek, perilaku hint dan `adaptive_profile` secara lokal. `generateAttemptAnalysis()` lalu dapat mengirim ringkasan tersebut ke Gemini. Prompt melarang model membuat soal, menyebut ID soal, atau mengubah skor/nilai backend; Gemini diminta menjelaskan pola kesulitan serta menghasilkan headline, ringkasan, kekuatan, area pengembangan, strategi belajar, motivasi, dan `teacher_diagnostic` (prioritas rendah/sedang/tinggi, learning gap, langkah tindak lanjut).

Dengan demikian, “profil siswa” terdiri dari dua lapis: metrik dan klasifikasi adaptif yang dihitung kode deterministik; lalu narasi interpretatif AI yang ditampilkan pada hasil/rincian guru. Diagnostik guru berasal dari AI, tetapi sebagai interpretasi atas bukti backend, bukan hasil profiling dasar. Jika Gemini tidak tersedia/gagal, fungsi menyusun analisis fallback berbasis metrik yang sama. Prioritas fallback menggunakan nilai (<60 tinggi, <80 atau ada aspek lemah sedang) dan dua kesalahan beruntun; hasil dari Gemini sendiri merupakan keluaran model sesuai prompt dan tidak tampak divalidasi ketat terhadap enum di kode.

Data prompt analisis mencakup nama siswa, skor total, capaian empat aspek, perilaku hint, aspek kuat/lemah, progres, recovery dan frekuensi tahap hint. Tidak ada data teks jawaban mentah yang dimasukkan ke prompt analisis tersebut.

## 6. Endpoint API

| Endpoint | Fungsi |
|---|---|
| `POST /api/room/join` | Validasi peserta/room, resume atau buat attempt dan soal pertama. |
| `GET /api/play?attemptId=...` | Baca attempt, soal aktif, hint terbuka; finalisasi jika waktu habis/room ditutup. |
| `POST /api/play` | Nilai jawaban, scaffolding retry, soal adaptif berikutnya atau finalisasi. |
| `POST /api/ai/hint` | Ambil/generate hint cached, catat hint dan update counter. |
| `/api/teacher/*` | Autentikasi dan pengelolaan kelas, bank soal, room, attempt, data, ekspor. |

## 7. Penyimpanan dan data utama

Nama koleksi yang digunakan mencakup `students`, `rooms`, `questions`, `attempts`, `attempt_questions`, dan `hint_logs`. `attempts` menyimpan peserta, room, status, nilai, hint dan ringkasan profil; `attempt_questions` menyimpan snapshot soal, jawaban, skor dan adaptasi; `questions.cached_hints` menyimpan paket bantuan. Implementasi `firebase-admin.js` menentukan penggunaan Firestore atau fallback lokal.

## 8. Konfigurasi dan pengujian tanpa kuota Gemini

Server membaca `GEMINI_API_KEY` dan `GEMINI_MODEL`; default model dalam kode adalah `gemini-3-flash-preview`. Jangan menyalin nilai rahasia dari `.env` ke dokumentasi, log, atau repository.

Untuk verifikasi yang tidak mengonsumsi kuota, jalankan pemeriksaan statis/review kode. Bila aplikasi lokal perlu dijalankan, pastikan `GEMINI_API_KEY` tidak disetel (atau kosong) di environment proses agar `generateHints()` memakai fallback dan `generateAttemptAnalysis()` mengembalikan analisis fallback. Periksa juga data seed: soal yang sudah mempunyai `cached_hints` dapat menggunakan cache. Hindari men-submit jawaban salah pada sesi yang punya key Gemini karena itu dapat memanggil `generateHints`; menyelesaikan attempt dengan key aktif dapat memanggil analisis Gemini. Seeder dan build tidak dijalankan dalam penyusunan dokumen ini. Tidak ada request Gemini yang dilakukan.

## 9. Batasan implementasi yang perlu diketahui

- Instruksi prompt bukan jaminan model tidak akan membocorkan jawaban; kode memeriksa struktur JSON dan jumlah hint, tetapi tidak melakukan audit semantik isi tiap hint. Tahap 5 memang memberi uraian penyelesaian yang lebih lengkap.
- `POST /api/ai/hint` menerima `attemptId`, `questionId`, dan `requestedStep`, tetapi route ini tidak tampak memvalidasi bahwa attempt tersebut peserta yang berhak atau question tersebut soal aktif milik attempt. Validasi akses perlu ditinjau sebelum penggunaan produksi.
- Endpoint hint manual mencatat permintaan dan menaikkan counter; pembatasan tahap di sana bergantung pada pemanggil UI. Batas server yang tampak eksplisit diterapkan di alur retry `/api/play` melalui pengaturan room.
- Analisis akhir dapat berjalan background pada jalur submit, sehingga hasil mungkin muncul sebelum `ai_analysis` tersimpan. UI melakukan polling untuk status hasil.
- Profil berbasis sedikit soal dapat berubah-ubah; label diagnostik adalah indikator asesmen dan sebaiknya ditafsirkan guru bersama konteks pembelajaran lain.

## Referensi source

- `app/api/room/join/route.js`
- `app/api/play/route.js`
- `app/api/ai/hint/route.js`
- `lib/adaptive.js`
- `lib/scoring.js`
- `lib/gemini.js`
- `lib/firebase-admin.js`
- `components/play/PlayQuizPage.js`
- `components/result/ResultQuizPage.js`
