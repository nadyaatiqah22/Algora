# Panduan Setup dan Deployment ALGORA

Panduan ini menjelaskan langkah-langkah konfigurasi environment, menjalankan pengembangan lokal, melakukan pengujian, hingga melakukan deployment **ALGORA** ke lingkungan produksi menggunakan Vercel atau VPS (*Virtual Private Server*).

---

## 1. Prasyarat

Sebelum memulai, pastikan perangkat dan akun yang digunakan telah memenuhi kebutuhan berikut.

| Komponen | Persyaratan | Keterangan |
|---|---|---|
| Node.js | v18.18+ atau v20+ | Digunakan untuk menjalankan Next.js 15 dan React 19. |
| npm | Tersedia | Digunakan untuk instalasi dependensi dan menjalankan script proyek. |
| Google Gemini API Key | Opsional untuk fallback lokal | Wajib diisi untuk mengaktifkan AI Scaffolding dan analisis dinamis. |
| Firebase Project | Cloud Firestore | Wajib untuk deployment produksi berbasis serverless seperti Vercel. |

**Tautan yang diperlukan:**
- [Google AI Studio](https://aistudio.google.com/) — memperoleh Gemini API Key.
- [Firebase Console](https://console.firebase.google.com/) — membuat dan mengelola proyek Firebase.
- [Vercel](https://vercel.com/) — melakukan deployment aplikasi.

---

## 2. Konfigurasi Environment

Buat file `.env` pada direktori root proyek ALGORA. Pastikan file tersebut sudah tercantum dalam `.gitignore` agar informasi kredensial tidak ikut terunggah ke repository.

Isi file `.env` dengan konfigurasi berikut:

```env
# ==========================================
# APLIKASI & AUTENTIKASI GURU
# ==========================================
NEXT_PUBLIC_APP_NAME="ALGORA"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
TEACHER_USERNAME="isi_username_guru"
TEACHER_PASSWORD="isi_password_guru_yang_kuat"
AUTH_SECRET="isi_string_acak_minimal_32_karakter"

# ==========================================
# GOOGLE GEMINI AI
# ==========================================
GEMINI_API_KEY="isi_api_key_gemini_anda"
GEMINI_MODEL="gemini-3-flash-preview"

# ==========================================
# FIREBASE CLIENT SDK
# ==========================================
NEXT_PUBLIC_FIREBASE_API_KEY="..."
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="..."
NEXT_PUBLIC_FIREBASE_PROJECT_ID="..."
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="..."
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="..."
NEXT_PUBLIC_FIREBASE_APP_ID="..."

# ==========================================
# FIREBASE ADMIN SDK
# ==========================================
FIREBASE_PROJECT_ID="..."
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxx@project-id.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

### Catatan konfigurasi

1. **GEMINI_MODEL**

   Model bawaan yang digunakan oleh `lib/gemini.js` adalah `gemini-3-flash-preview`.

2. **GEMINI_API_KEY**

   Jika API Key tidak diisi, sistem akan menggunakan mekanisme fallback statis melalui `CT_FALLBACK_HINTS` dan `defaultAnalysis`. Dengan demikian, aplikasi tetap dapat berjalan tanpa layanan AI dinamis.

3. **FIREBASE_PRIVATE_KEY**

   File `lib/firebase-admin.js` mengonversi karakter `\n` menjadi baris baru menggunakan:

   ```javascript
   .replace(/\\n/g, "\n")
   ```

   Oleh karena itu, private key perlu ditulis menggunakan tanda kutip ganda di dalam file `.env`.

> **Penting:** Jangan pernah mengunggah file `.env` atau membagikan kredensial Firebase Admin SDK dan Gemini API Key ke publik.

---

## 3. Konfigurasi Penyimpanan Data

ALGORA mendukung dua mekanisme penyimpanan data, yaitu penyimpanan lokal menggunakan `database.json` dan penyimpanan cloud menggunakan Cloud Firestore.

Pemilihan backend dilakukan secara otomatis ketika aplikasi dijalankan melalui `lib/firebase-admin.js`.

| Konfigurasi Environment | Backend Aktif | Penggunaan |
|---|---|---|
| `FIREBASE_CLIENT_EMAIL` dan `FIREBASE_PRIVATE_KEY` terisi | **Cloud Firestore** | Direkomendasikan untuk deployment produksi, termasuk Vercel dan lingkungan multi-instance. |
| Salah satu atau kedua variabel kosong | **Local JSON (`database.json`)** | Digunakan untuk pengembangan dan pengujian lokal. |

### Perbedaan penggunaan

**A. Local JSON**

- Data disimpan dalam file `database.json`.
- Cocok untuk pengembangan dan pengujian pada perangkat lokal.
- Tidak membutuhkan konfigurasi Firebase Admin SDK.

**B. Cloud Firestore**

- Data disimpan pada layanan database Firebase.
- Membutuhkan kredensial Firebase Admin SDK.
- Mendukung penyimpanan data untuk lingkungan produksi dan aplikasi serverless.

> **Penting:** Filesystem pada Vercel bersifat ephemeral dan tidak dapat digunakan sebagai penyimpanan persisten. Oleh karena itu, jangan menggunakan `database.json` sebagai backend produksi di Vercel. Pastikan kredensial Firebase Admin SDK telah dikonfigurasi sebelum deployment.

---

## 4. Setup dan Pengujian Lokal

Ikuti tahapan berikut untuk menjalankan ALGORA pada lingkungan pengembangan lokal.

### 4.1 Instalasi Dependensi

Buka terminal pada direktori root proyek, kemudian jalankan:

```bash
npm install
```

Perintah tersebut digunakan untuk menginstal seluruh dependensi yang dibutuhkan oleh aplikasi.

### 4.2 Inisialisasi Data Demo

Jalankan perintah berikut untuk mengisi data awal:

```bash
npm run seed
```

Script `scripts/seed-firestore.mjs` akan menyiapkan data demo pada `database.json` untuk penggunaan lokal.

Data yang disediakan meliputi:

| Data | Detail |
|---|---|
| Akun Guru | Dikonfigurasi di `.env` (`TEACHER_USERNAME` & `TEACHER_PASSWORD`), bukan di `database.json` |
| Kelas Awal | 6 kelas, mulai dari `11 TKJ 1` hingga `11 TKJ 6` |
| Bank Soal | 12 butir soal, terdiri dari 3 soal untuk setiap aspek CT |
| Jenis Soal | `mcq`, `ordering`, dan `short_answer` |
| Sistem Kesulitan | Tidak menggunakan klasifikasi level kesulitan soal |
| Room Uji Coba | Kode `DEMO88` |
| Data Attempt | 2 data attempt contoh |

Akses halaman login guru melalui:

```text
http://localhost:3000/teacher/login
```

Halaman utama aplikasi dapat diakses melalui:

```text
http://localhost:3000
```

### 4.3 Pengujian Adaptive Learning Engine

Jalankan script pengujian untuk memverifikasi skenario Adaptive Learning Engine:

```bash
node scripts/test-adaptive.mjs
```

Script ini menjalankan pengujian terhadap skenario A–E yang telah disiapkan.

### 4.4 Menjalankan Server Development

Setelah instalasi dan inisialisasi data selesai, jalankan:

```bash
npm run dev
```

Aplikasi dapat diakses melalui:

```text
http://localhost:3000
```

### Catatan Seeding Cloud Firestore

Perintah `npm run seed` hanya menulis data ke `database.json`, bukan ke Cloud Firestore.

Jika menggunakan proyek Firebase baru untuk deployment produksi, pastikan dokumen akun guru awal telah dibuat secara manual pada koleksi `users` dengan struktur field berikut:

| Field | Nilai |
|---|---|
| `id` | ID pengguna |
| `email` | Email akun guru |
| `name` | Nama guru |
| `role` | `teacher` |

Setelah akun tersedia, guru dapat melakukan login melalui `/teacher/login` untuk membuat kelas, mengelola bank soal, dan membuat room pembelajaran melalui Portal Guru.

### 4.5 Verifikasi Build Produksi Lokal

Sebelum melakukan deployment, lakukan pengujian build produksi dengan menjalankan:

```bash
npm run build
```

Jika proses build berhasil, jalankan aplikasi dalam mode produksi:

```bash
npm run start
```

Tahap ini bertujuan memastikan aplikasi dapat berjalan menggunakan hasil build produksi, bukan hanya melalui development server.

---

## 5. Deployment ke Vercel

Vercel dapat digunakan untuk melakukan deployment ALGORA dengan konfigurasi Next.js dan Cloud Firestore sebagai penyimpanan data.

### Langkah 1 — Menyiapkan Firebase

1. Buka [Firebase Console](https://console.firebase.google.com/).
2. Pilih atau buat proyek Firebase.
3. Aktifkan layanan **Cloud Firestore**.
4. Buka menu **Project Settings → Service Accounts**.
5. Pilih **Generate new private key** untuk memperoleh kredensial Firebase Admin SDK.
6. Simpan kredensial tersebut dengan aman.

### Langkah 2 — Mengunggah Repository

1. Pastikan source code ALGORA telah diunggah ke GitHub, GitLab, atau Bitbucket.
2. Buka [Vercel Dashboard](https://vercel.com/).
3. Pilih **Add New → Project**.
4. Impor repository ALGORA.
5. Pastikan framework preset menggunakan **Next.js**.
6. Gunakan perintah build berikut:

```bash
npm run build
```

### Langkah 3 — Mengatur Environment Variables

Buka menu:

```text
Project Settings → Environment Variables
```

Tambahkan seluruh variabel environment yang telah dijelaskan pada Bagian 2.

Perhatikan beberapa hal berikut:

- Sesuaikan `NEXT_PUBLIC_APP_URL` dengan domain deployment.
- Masukkan Gemini API Key yang valid.
- Pastikan seluruh kredensial Firebase Client SDK telah sesuai.
- Pastikan Firebase Admin SDK memiliki `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, dan `FIREBASE_PRIVATE_KEY` yang valid.

### Langkah 4 — Deployment dan Pengujian

Setelah konfigurasi selesai:

1. Jalankan proses deployment melalui Vercel.
2. Tunggu hingga proses build dan deployment berhasil.
3. Pastikan akun guru awal telah tersedia pada koleksi `users` di Cloud Firestore.
4. Uji login guru melalui `/teacher/login`.
5. Uji alur pembelajaran siswa melalui halaman utama `/`.
6. Pastikan data kelas, room, soal, dan hasil pengerjaan tersimpan dengan benar di Cloud Firestore.

---

## 6. Deployment Self-Hosted (VPS / Node.js)

Selain Vercel, ALGORA dapat dijalankan pada server VPS yang mendukung Node.js.

### 6.1 Instalasi dan Build

Masuk ke direktori proyek pada server, kemudian jalankan:

```bash
npm ci
npm run build
```

Pastikan file `.env` telah dikonfigurasi dengan benar sebelum aplikasi dijalankan.

### 6.2 Menjalankan Aplikasi Menggunakan PM2

Instal PM2 secara global:

```bash
npm install -g pm2
```

Jalankan aplikasi ALGORA:

```bash
pm2 start npm --name "algora" -- start
```

Simpan konfigurasi proses agar dapat dipulihkan:

```bash
pm2 save
```

### 6.3 Konfigurasi Reverse Proxy

Untuk mengakses aplikasi melalui domain publik, gunakan reverse proxy seperti:

- **Nginx**
- **Caddy**

Arahkan reverse proxy menuju alamat lokal aplikasi:

```text
http://localhost:3000
```

Pastikan domain telah menggunakan SSL/TLS sehingga aplikasi dapat diakses melalui protokol HTTPS.

---

## 7. Troubleshooting

Bagian ini memuat beberapa masalah yang mungkin ditemukan selama proses pengembangan maupun deployment ALGORA.

| Permasalahan | Penyebab atau Solusi |
|---|---|
| `ENOENT` pada folder `.next` ketika menjalankan `npm run build` di Windows | Hentikan proses `npm run dev` yang masih aktif, hapus folder `.next`, kemudian jalankan ulang `npm run build`. |
| Hint atau analisis AI menampilkan teks fallback | Periksa validitas API Key, kuota Gemini, dan nama model pada `GEMINI_MODEL`. |
| Data tidak tersimpan secara persisten di Vercel | Pastikan `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, dan `FIREBASE_PRIVATE_KEY` telah dikonfigurasi pada Environment Variables Vercel. |
| Gagal login melalui `/teacher/login` | Pastikan `TEACHER_USERNAME`, `TEACHER_PASSWORD`, dan `AUTH_SECRET` sudah diisi pada `.env` (atau Environment Variables Vercel) dan input dimasukkan persis sama (peka huruf besar/kecil). |
| Hint AI tidak dapat diakses setelah soal dihapus | Hindari menghapus soal yang sedang dikerjakan siswa aktif karena endpoint `/api/ai/hint` membaca dokumen dari koleksi `questions`. |

### Catatan Tambahan

**1. Cache Hint AI**

Lima tahapan hint (*5-step scaffolding*) disimpan dalam `questions.cached_hints` ketika soal dibuat. Mekanisme ini digunakan untuk mengurangi pemanggilan API dan menghemat kuota Gemini.

**2. Penghapusan Soal saat Sesi Berlangsung**

Hindari menghapus soal yang masih digunakan oleh siswa aktif. Meskipun penilaian dan riwayat sesi yang telah selesai tetap aman melalui `question_snapshot`, permintaan hint manual melalui `/api/ai/hint` masih membaca dokumen pada koleksi `questions`.

---

## 8. Checklist Sebelum Deployment

Gunakan checklist berikut untuk memastikan seluruh konfigurasi utama telah disiapkan sebelum aplikasi dipublikasikan.

- [ ] Node.js dan npm telah terinstal.
- [ ] Seluruh dependensi proyek telah terinstal.
- [ ] File `.env` telah dikonfigurasi.
- [ ] Gemini API Key telah diisi dan diuji.
- [ ] Firebase Project dan Cloud Firestore telah diaktifkan.
- [ ] Kredensial Firebase Admin SDK telah dikonfigurasi.
- [ ] Akun guru awal telah tersedia pada koleksi `users`.
- [ ] Pengujian Adaptive Learning Engine telah dijalankan.
- [ ] `npm run build` berhasil dijalankan.
- [ ] Deployment telah berhasil.
- [ ] Login guru dan alur pembelajaran siswa telah diuji.
- [ ] Penyimpanan data telah diverifikasi menggunakan Cloud Firestore.

---

**ALGORA — Adaptive Learning with AI Scaffolding**
*Panduan ini digunakan sebagai dokumentasi teknis untuk proses instalasi, konfigurasi, pengujian, dan deployment sistem ALGORA.*