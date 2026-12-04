# ALGORA 🧠
### Adaptive Computational Thinking Assessment Platform
> Platform asesmen *Computational Thinking* (Berpikir Komputasional) adaptif dengan dukungan **5-Step AI Scaffolding** dan diagnostik intervensi guru.

Dikembangkan menggunakan **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, **Firebase / Cloud Firestore**, dan **Google Gemini AI**.

---

## 📌 Ringkasan Proyek

**ALGORA** merupakan platform asesmen digital yang dirancang untuk mengukur dan memetakan kemampuan Berpikir Komputasional siswa secara adaptif melalui empat aspek utama:
1. **Dekomposisi (*Decomposition*)**
2. **Pengenalan Pola (*Pattern Recognition*)**
3. **Abstraksi (*Abstraction*)**
4. **Berpikir Algoritmik (*Algorithmic Thinking*)**
ALGORA menerapkan mekanisme *Rule-Based Adaptive Engine* yang memungkinkan alur pengerjaan soal menyesuaikan performa siswa selama asesmen berlangsung.
Selain itu, ALGORA menyediakan pendampingan bertahap melalui **5-Step AI Scaffolding** yang membantu siswa memahami permasalahan tanpa langsung membocorkan kunci jawaban.
Platform ini juga dilengkapi halaman hasil secara *real-time* dengan analisis berbantuan AI serta portal guru untuk memantau perkembangan kelas, mengidentifikasi siswa yang membutuhkan intervensi pembelajaran, dan mengekspor rekapitulasi hasil asesmen.

---

## ✨ Fitur Utama

### 1. Portal Siswa
- **Beranda Informatif**  
  Menyediakan halaman utama dengan navigasi Tentang ALGORA, Fitur, Panduan, dan FAQ, serta pemilihan kelas secara dinamis.
- **Anti-Duplikasi dan Auto-Resume Sesi**  
  Memvalidasi kode room, nama siswa, kelas, dan nomor absen untuk mencegah duplikasi peserta. Siswa juga dapat melanjutkan pengerjaan secara otomatis ketika koneksi terputus.
- **Tiga Variasi Tipe Soal**
  - Pilihan Ganda (`mcq`) dengan pengacakan opsi secara deterministik berdasarkan identitas attempt.
  - Mengurutkan Langkah (`ordering`) dengan pengacakan urutan awal.
  - Isian Singkat (`short_answer`) dengan mekanisme pencocokan kata kunci yang diterima.
- **5-Step AI Scaffolding**  
  Menyediakan petunjuk bertahap berbantuan Google Gemini melalui lima tahapan:
  1. Pemantik
  2. Konsep
  3. Struktur
  4. Contoh atau Analogi
  5. Penjelasan
  Sistem dilengkapi caching petunjuk per soal, mekanisme fallback otomatis, dan penalti skor sebesar 5% untuk setiap penggunaan langkah bantuan.
- **Halaman Hasil Real-Time**  
  Menampilkan hasil pengerjaan setelah asesmen selesai. Proses analisis AI berjalan di latar belakang dengan mekanisme *auto-polling* setiap 2,5 detik dan animasi *skeleton loading* selama pemrosesan berlangsung.

### 2. Portal Guru (`/teacher/*`)
- **Dashboard Analitik Live**
  - Pembaruan data otomatis setiap 10 detik.
  - Empat indikator KPI utama.
  - Visualisasi capaian berdasarkan empat aspek Berpikir Komputasional.
  - Distribusi status siswa berdasarkan hasil asesmen:
    - Baik: ≥ 80
    - Cukup: 70–79
    - Perlu Diperhatikan: < 70
  - Daftar siswa yang membutuhkan intervensi pembelajaran.
- **Manajemen Room Latihan**
  - Membuat dan mengelola kode room.
  - Mengatur durasi dan jumlah soal.
  - Mengaktifkan atau menonaktifkan mode adaptif.
  - Mengatur batas penggunaan petunjuk.
  - Memantau peserta secara langsung.
  - Menghapus sesi *attempt*.
  - Mengekspor rekapitulasi nilai ke format CSV dengan dukungan UTF-8 BOM agar kompatibel dengan Microsoft Excel.
- **Bank Soal Berpikir Komputasional**
  - Mengelola soal pilihan ganda, mengurutkan langkah, dan isian singkat.
  - Fitur *auto-generate* soal.
  - Penyimpanan `cached_hints` dari Gemini ketika soal dibuat.
- **Manajemen Kelas dan Riwayat Peserta Didik**
  - Mengelola data kelas atau rombongan belajar (CRUD).
  - Melihat riwayat pengerjaan siswa dari berbagai room.
  - Menampilkan rincian setiap attempt.
  - Menghapus data riwayat pengerjaan.

---

## 🛠️ Teknologi yang Digunakan
| Komponen               | Teknologi                  
|---                     |---
| Framework              | Next.js `^15.2.1` (App Router) 
| Frontend               | React `^19.0.0` 
| Styling                | Tailwind CSS `^4.0.9` 
| Icons                  | Lucide Icons 
| Database               | Cloud Firestore 
| Firebase Admin SDK     | `firebase-admin` `^13.2.0` 
| Firebase Client SDK    | `firebase` `^11.4.0` 
| AI Engine              | Google Gemini 
| Gemini SDK             | `@google/generative-ai` `^0.24.0` 
| Default AI Model       | `gemini-3-flash-preview` 
| Utilities              | `clsx`, `tailwind-merge`, `date-fns` 
| Local Database Fallback| `database.json` 

---

## 📂 Struktur Direktori Proyek

```text
ALGORA/
│
├── app/
│   ├── api/
│   │   ├── join/
│   │   ├── play/
│   │   ├── ai/
│   │   │   └── hint/
│   │   └── teacher/
│   │
│   ├── play/
│   │   └── [attemptId]/
│   │       └── page.jsx
│   │
│   ├── result/
│   │   └── [attemptId]/
│   │       └── page.jsx
│   │
│   └── teacher/
│       ├── login/
│       ├── dashboard/
│       ├── rooms/
│       ├── questions/
│       ├── classes/
│       ├── students/
│       └── attempts/
│
├── components/
│   └── Komponen UI siswa dan portal guru
│
├── lib/
│   ├── adaptive.js          # Rule-Based Adaptive Engine
│   ├── firebase.js          # Firebase Client SDK
│   ├── firebase-admin.js    # Firestore dan database fallback
│   ├── gemini.js            # AI Scaffolding dan analisis attempt
│   ├── randomizer.js        # PRNG dan pengacakan opsi soal
│   └── scoring.js           # Penilaian dan kalkulasi aspek CT
│
├── scripts/
│   └── seed-firestore.mjs   # Seeder data demo
│
├── middleware.js            # Proteksi rute portal guru
├── PRD.md                   # Product Requirements Document
├── DEPLOYMENT.md            # Panduan konfigurasi dan deployment
├── package.json
└── README.md
```

---

## 🚀 Instalasi dan Menjalankan Aplikasi

### Prasyarat
Pastikan perangkat telah memiliki:
- Node.js
- npm
- Git (opsional)
- Browser modern

### 1. Clone Repository
```bash
git clone <repository-url>
cd ALGORA
```
Jika proyek sudah tersedia secara lokal, langsung buka direktori proyek melalui terminal.

### 2. Instalasi Dependencies
Jalankan perintah berikut:
```bash
npm install
```

### 3. Konfigurasi Environment Variables
Buat file `.env` pada direktori utama proyek.
Sesuaikan konfigurasi dengan panduan yang tersedia di `DEPLOYMENT.md`.
Untuk pengujian lokal tanpa Cloud Firestore, kredensial berikut dapat dikosongkan:
```env
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
```
Dengan konfigurasi tersebut, aplikasi akan menggunakan `database.json` sebagai penyimpanan data lokal.

### 4. Menjalankan Seeder Demo
Untuk menginisialisasi data awal pada mode lokal, jalankan:
```bash
npm run seed
```
Seeder akan menghasilkan data awal yang meliputi:
- Enam kelas, yaitu `11 TKJ 1` hingga `11 TKJ 6`.
- Bank soal berdasarkan empat aspek Berpikir Komputasional.
- Soal dengan tipe MCQ, Ordering, dan Short Answer.
- Dua contoh riwayat pengerjaan (*attempt*).
- Satu room latihan dengan kode `DEMO88`.

### 5. Menjalankan Development Server
```bash
npm run dev
```
Setelah server berjalan, buka aplikasi melalui browser.

**Akses Aplikasi:**
| Halaman       | URL 
|---            |---
| Beranda Siswa | http://localhost:3000 
| Portal Guru   | http://localhost:3000/teacher/login 

**Konfigurasi Akun Guru & Uji Coba:**
- Autentikasi guru menggunakan akun tunggal berbasis **Username & Password** yang dikonfigurasi pada environment variables server (`TEACHER_USERNAME`, `TEACHER_PASSWORD`, `AUTH_SECRET` di file `.env`).
- **Kode Room Demo:** `DEMO88`

> **Catatan:** Jangan menyimpan kredensial guru secara terbuka di repository Git. Atur selalu melalui `.env` lokal atau Environment Variables di platform deployment.

---

## Build dan Deployment

### Build Produksi
Untuk membuat build aplikasi produksi:
```bash
npm run build
```

Setelah proses build berhasil, jalankan aplikasi menggunakan:
```bash
npm run start
```

### Deployment
ALGORA dapat dikonfigurasi untuk deployment menggunakan:
- Vercel
- VPS (Virtual Private Server)
Panduan konfigurasi Firebase, Gemini API, environment variables, dan deployment tersedia pada dokumen:
[`DEPLOYMENT.md`](./DEPLOYMENT.md)

---

## 📚 Dokumentasi Proyek

| Dokumentasi                        | Deskripsi 
|---                                 |---        
| [`README.md`](./README.md)         | Informasi umum, fitur, teknologi, dan panduan instalasi ALGORA. 
| [`PRD.md`](./PRD.md)               | Spesifikasi produk, alur fitur, aturan mesin adaptif, skema data, dan dokumentasi endpoint API.            
| [`DEPLOYMENT.md`](./DEPLOYMENT.md) | Panduan konfigurasi environment variables, Firestore, Gemini API, dan deployment produksi. 

---

## 👩‍💻 DEVELOPER:
Nadya Atiqah Adha  
Pendidikan Teknologi Informasi  
Fakultas Teknik  
Universitas Negeri Surabaya
#   A l g o r a  
 