// components/home/HomePage.js
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import logoImg from "@/app/logo1.png";
import {
  ArrowRight,
  BookOpen,
  Brain,
  Sparkles,
  Trophy,
  Menu,
  X,
  Info,
  HelpCircle,
  CheckCircle2,
  ChevronDown,
  Layers,
  Compass,
  GraduationCap,
  AlertCircle,
  Clock,
  CircleDot,
  GitBranch,
  ScanSearch,
  Filter,
  ListChecks,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function HomePage() {
  const router = useRouter();

  // Form State
  const [roomCode, setRoomCode] = useState("");
  const [studentName, setStudentName] = useState("");
  const [studentAbsent, setStudentAbsent] = useState("");
  const [className, setClassName] = useState("11 TKJ 1");
  const [classList, setClassList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Navigation & Modal Section State
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  const [openFaqIndex, setOpenFaqIndex] = useState(null);
  const [ctStats, setCtStats] = useState({
    totalCompleted: 0,
    aspectAverages: {
      decomposition: 0,
      pattern_recognition: 0,
      abstraction: 0,
      algorithmic: 0,
    },
  });

  useEffect(() => {
    async function loadClasses() {
      try {
        const res = await fetch("/api/teacher/classes");
        if (res.ok) {
          const d = await res.json();
          if (Array.isArray(d.classes) && d.classes.length > 0) {
            setClassList(d.classes);
            setClassName(d.classes[0].name);
          }
        }
      } catch (err) {
        console.error("Gagal memuat daftar kelas:", err);
      }
    }
    async function loadCtStats() {
      try {
        const res = await fetch("/api/home/ct-stats", { cache: "no-store" });
        if (res.ok) {
          const d = await res.json();
          if (d?.aspectAverages) {
            setCtStats({
              totalCompleted: d.totalCompleted || 0,
              aspectAverages: d.aspectAverages,
            });
          }
        }
      } catch (err) {
        console.error("Gagal memuat statistik CT:", err);
      }
    }
    loadClasses();
    loadCtStats();
  }, []);

  const handleJoin = async (e) => {
    e.preventDefault();

    if (!roomCode?.trim()) {
      setError("Silakan isi Kode Room terlebih dahulu.");
      return;
    }
    if (!studentName?.trim()) {
      setError("Silakan isi Nama Lengkap Siswa.");
      return;
    }
    if (!className?.trim()) {
      setError("Silakan pilih Kelas siswa.");
      return;
    }
    if (!studentAbsent || String(studentAbsent).trim() === "") {
      setError("Silakan lengkapi Nomor Absen siswa.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/room/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: roomCode.trim().toUpperCase(),
          studentName: studentName.trim(),
          studentAbsent: String(studentAbsent).trim(),
          className: className.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal bergabung ke room.");
      }

      router.push(data.redirectUrl || `/play/${data.attemptId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const navLinks = [
    { id: "about", label: "Tentang ALGORA", icon: Info },
    { id: "features", label: "Fitur", icon: Sparkles },
    { id: "guide", label: "Panduan", icon: Compass },
    { id: "faq", label: "FAQ", icon: HelpCircle },
  ];

  const ctModules = [
    {
      title: "Dekomposisi Masalah Jaringan",
      duration: "10 menit",
      status: "Selesai",
      statusType: "done",
      icon: GitBranch,
    },
    {
      title: "Pengenalan Pola Deret & Logika",
      duration: "12 menit",
      status: "Sedang dipelajari",
      statusType: "active",
      icon: ScanSearch,
    },
    {
      title: "Abstraksi Data Troubleshooting",
      duration: "10 menit",
      status: "Belum dimulai",
      statusType: "todo",
      icon: Filter,
    },
    {
      title: "Penyusunan Alur Algoritmik",
      duration: "15 menit",
      status: "Belum dimulai",
      statusType: "todo",
      icon: ListChecks,
    },
  ];

  const faqs = [
    {
      q: "Apa itu platform ALGORA?",
      a: "ALGORA adalah platform asesmen formatif berpikir komputasional (Computational Thinking) yang dilengkapi mesin pembelajaran adaptif berbasis pola jawaban dan 5-Step AI Scaffolding Google Gemini.",
    },
    {
      q: "Bagaimana cara kerja tes adaptif di ALGORA?",
      a: "Sistem menganalisis pola jawaban, frekuensi kesalahan pada tiap aspek Berpikir Komputasional, serta respons Anda terhadap bantuan AI Scaffolding. Jika Anda mengalami kesulitan pada satu aspek, sistem menyediakan latihan penguatan yang relevan sambil tetap menjaga progres aspek lainnya.",
    },
    {
      q: "Apakah membuka petunjuk AI mengurangi nilai saya?",
      a: "Ya, setiap 1 langkah petunjuk yang dibuka dikenakan penalti pedagogis sebesar 5% dari bobot soal. Siswa didorong untuk berpikir mandiri terlebih dahulu sebelum membuka petunjuk berikutnya.",
    },
    {
      q: "Bisakah siswa kembali ke soal sebelumnya?",
      a: "Secara default, navigasi kembali dinonaktifkan agar proses adaptasi alur soal berlangsung runtut sesuai performa jawaban terkini.",
    },
    {
      q: "Bagaimana jika siswa tidak sengaja keluar atau koneksi terputus?",
      a: "Masukkan kembali Kode Room, Nama, Kelas, dan Nomor Absen yang sama persis di halaman depan. Sistem otomatis melanjutkan pengerjaan Anda dari soal yang sedang aktif.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col w-full min-w-[360px]">
      {/* Navbar Kaca Fungsional */}
      <header className="sticky top-0 z-30 px-3 sm:px-6 pt-3">
        <div className="glass max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-3 font-black tracking-tight select-none min-h-[44px]"
          >
            <img
              src={logoImg.src}
              alt="Logo ALGORA"
              className="w-9 h-9 rounded-[10px] object-cover shrink-0"
            />
            <span className="font-display text-lg sm:text-xl font-extrabold text-[var(--text)]">
              ALGORA
            </span>
          </Link>

          {/* Menu Navigasi Desktop */}
          <nav aria-label="Navigasi Utama" className="hidden md:flex items-center gap-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  suppressHydrationWarning
                  onClick={() => setActiveModal(item.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-[10px] text-sm font-semibold text-[var(--text-2)] hover:text-[var(--red-text)] hover:bg-[var(--red-tint)] transition cursor-pointer"
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Kontrol Tema & Menu Mobile */}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka Menu Navigasi"
              className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[10px] text-[var(--text)] hover:bg-[var(--red-tint)] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="glass relative w-[280px] max-w-[85vw] h-full flex flex-col z-10 modal-enter rounded-l-none">
            <div className="h-16 px-4 border-b border-[var(--surface-border)] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src={logoImg.src}
                  alt="Logo ALGORA"
                  className="w-8 h-8 rounded-[10px] object-cover shrink-0"
                />
                <span className="font-display font-bold text-sm text-[var(--text)]">
                  Menu ALGORA
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup Menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] rounded-[10px] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 p-3 space-y-1.5 overflow-y-auto">
              <p className="px-3 text-xs font-bold uppercase tracking-wider text-[var(--text-2)] mb-2">
                Informasi Platform
              </p>
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setActiveModal(item.id);
                    }}
                    className="w-full flex items-center gap-3 px-3.5 min-h-[44px] rounded-[10px] text-sm font-semibold text-[var(--text)] hover:bg-[var(--red-tint)] transition text-left cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-[var(--red-text)]" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-3 border-t border-[var(--surface-border)]">
              <Link
                href="/teacher/login"
                onClick={() => setMobileMenuOpen(false)}
                className="btn-primary w-full flex items-center justify-center gap-2 px-4 text-sm"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Masuk Portal Guru</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Konten Utama: Grid 12 Kolom, Hero Rata Kiri, Tata Letak Asimetris */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        {/* Hero Rata Kiri */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-8 space-y-4 text-left">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border border-[var(--glass-accent-border)] bg-[var(--red-tint)] text-[var(--red-text)]">
              <Sparkles className="w-3.5 h-3.5" />
              Asesmen Berpikir Komputasional Adaptif &amp; AI Scaffolding
            </span>

            <h1 className="font-display text-[32px] sm:text-[40px] font-bold leading-[1.15] text-[var(--text)]">
              ALGORA: Evaluasi Logika Komputasi yang Adaptif dan Terbimbing
            </h1>

            <p className="text-base sm:text-[17px] text-[var(--text-2)] max-w-2xl leading-[1.65]">
              Ukur penguasaan Dekomposisi, Pengenalan Pola, Abstraksi, dan Berpikir Algoritmik siswa SMK. Sistem menyesuaikan alur soal berdasarkan pola kesalahan dan menyediakan bimbingan bertahap tanpa langsung membocorkan jawaban.
            </p>
          </div>

          <div className="lg:col-span-4">
            <div className="glass p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[var(--text-2)] uppercase tracking-wider">Cakupan Instrumen</span>
                <span className="font-mono text-[var(--red-text)]">4 Pilar CT</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: "100%" }} />
              </div>
              <p className="text-xs text-[var(--text-2)]">
                Rata-rata durasi sesi: <strong className="font-mono text-[var(--text)]">25–45 menit</strong>
              </p>
            </div>
          </div>
        </section>

        {/* Grid Asimetris 12 Kolom: 1 Kartu Utama Besar (7 col) + Panel Sekunder Lebih Kecil (5 col) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Kartu Utama Besar: Form Masuk Room Siswa (Permukaan Solid untuk Kenyamanan Baca/Input) */}
          <div className="lg:col-span-7 surface-solid card-active-edge p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-[24px] sm:text-[28px] font-bold text-[var(--text)] flex items-center gap-2.5">
                  <Brain className="w-6 h-6 text-[var(--red)] shrink-0" />
                  <span>Masuk Room Latihan</span>
                </h2>
                <span
                  className="px-3 py-1 rounded-full text-xs font-bold shrink-0"
                  style={{ backgroundColor: "var(--gold)", color: "#2B1A1C" }}
                >
                  Sesi Aktif
                </span>
              </div>
              <p className="text-sm text-[var(--text-2)] leading-[1.6]">
                Masukkan kode room dari guru serta identitas lengkap untuk memulai atau melanjutkan pengerjaan.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-[10px] bg-[var(--red-tint)] border border-[var(--glass-accent-border)] text-[var(--red-text)] text-sm font-semibold flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label
                  htmlFor="roomCode"
                  className="block text-sm font-bold text-[var(--text)] mb-1.5"
                >
                  Kode Room <span className="text-[var(--red-text)] font-mono text-xs">(Contoh: DEMO88)</span>
                </label>
                <input
                  id="roomCode"
                  type="text"
                  placeholder="DEMO88"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  className="input-warm w-full px-4 py-2.5 text-base font-mono font-bold uppercase placeholder:normal-case"
                  required
                  suppressHydrationWarning
                />
              </div>

              <div>
                <label
                  htmlFor="studentName"
                  className="block text-sm font-bold text-[var(--text)] mb-1.5"
                >
                  Nama Lengkap Siswa
                </label>
                <input
                  id="studentName"
                  type="text"
                  placeholder="Contoh: Nadia Pratama"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="input-warm w-full px-4 py-2.5 text-base"
                  required
                  suppressHydrationWarning
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="className"
                    className="block text-sm font-bold text-[var(--text)] mb-1.5"
                  >
                    Kelas
                  </label>
                  <select
                    id="className"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="input-warm w-full px-4 py-2.5 text-sm font-semibold"
                    suppressHydrationWarning
                  >
                    {classList.length > 0 ? (
                      classList.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="11 TKJ 1">11 TKJ 1</option>
                        <option value="11 TKJ 2">11 TKJ 2</option>
                        <option value="11 TKJ 3">11 TKJ 3</option>
                        <option value="11 TKJ 4">11 TKJ 4</option>
                        <option value="11 TKJ 5">11 TKJ 5</option>
                        <option value="11 TKJ 6">11 TKJ 6</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="studentAbsent"
                    className="block text-sm font-bold text-[var(--text)] mb-1.5"
                  >
                    Nomor Absen
                  </label>
                  <input
                    id="studentAbsent"
                    type="number"
                    min="1"
                    max="99"
                    placeholder="Contoh: 12"
                    value={studentAbsent}
                    onChange={(e) => setStudentAbsent(e.target.value)}
                    className="input-warm w-full px-4 py-2.5 text-base font-mono"
                    required
                    suppressHydrationWarning
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                suppressHydrationWarning
                className="btn-primary w-full px-5 py-3 text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <span>{loading ? "Menyiapkan Sesi Asesmen..." : "Mulai Asesmen Sekarang"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Kolom Sekunder Lebih Kecil (5 col): Portal Guru + Daftar Pilar Materi */}
          <div className="lg:col-span-5 space-y-6">
            {/* Kartu Kaca Aksen: Portal Pendidik */}
            <div className="glass--accent p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="w-10 h-10 rounded-[10px] bg-[var(--red)] text-white flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono font-bold text-[var(--red-text)] px-2.5 py-1 rounded-full bg-[var(--surface-solid)] border border-[var(--surface-border)]">
                  Kode Demo: DEMO88
                </span>
              </div>

              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-bold text-[var(--text)]">
                  Portal Pendidik &amp; Guru
                </h2>
                <p className="text-sm text-[var(--text-2)] leading-[1.6]">
                  Kelola bank soal, pantau pola kesulitan siswa secara langsung, tinjau riwayat AI Scaffolding, dan unduh rekap CSV.
                </p>
              </div>

              <Link
                href="/teacher/login"
                className="btn-secondary w-full px-4 py-2.5 text-sm flex items-center justify-center gap-2"
              >
                <GraduationCap className="w-4 h-4 text-[var(--red-text)]" />
                <span>Masuk Portal Guru</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Kartu Kaca Rata-Rata Capaian 4 Pilar CT (Sinkron dengan Dashboard Guru) */}
            <div className="glass p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-[var(--text)]">
                    Rata-Rata Capaian 4 Pilar CT
                  </h3>
                  <p className="text-xs text-[var(--text-2)]">
                    Persentase penguasaan di seluruh peserta didik
                  </p>
                </div>
                <span className="text-[11px] font-mono font-semibold text-[var(--text-2)] shrink-0">
                  {ctStats.totalCompleted} selesai
                </span>
              </div>

              {(() => {
                const pillarMeta = [
                  { key: "decomposition", label: "Dekomposisi", color: "#dc2626" },
                  { key: "pattern_recognition", label: "Pengenalan Pola", color: "#f59e0b" },
                  { key: "abstraction", label: "Abstraksi", color: "#10b981" },
                  { key: "algorithmic", label: "Berpikir Algoritmik", color: "#3b82f6" },
                ];
                const items = pillarMeta.map((asp) => ({
                  ...asp,
                  value: Number(ctStats.aspectAverages?.[asp.key] || 0),
                }));
                const total = items.reduce((sum, item) => sum + item.value, 0);
                const overallAvg = items.length > 0 ? Math.round(total / items.length) : 0;
                const radius = 54;
                const circumference = 2 * Math.PI * radius;
                let cumulativeOffset = 0;

                return (
                  <div className="flex flex-col sm:flex-row items-center gap-5 py-1">
                    <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                      <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                        <circle
                          cx="70"
                          cy="70"
                          r={radius}
                          fill="none"
                          stroke="var(--surface-border)"
                          strokeWidth="18"
                        />
                        {total > 0 &&
                          items.map((item) => {
                            const sliceLength = (item.value / total) * circumference;
                            const dashArray = `${sliceLength} ${circumference - sliceLength}`;
                            const dashOffset = -cumulativeOffset;
                            cumulativeOffset += sliceLength;

                            return (
                              <circle
                                key={item.key}
                                cx="70"
                                cy="70"
                                r={radius}
                                fill="none"
                                stroke={item.color}
                                strokeWidth="18"
                                strokeDasharray={dashArray}
                                strokeDashoffset={dashOffset}
                                strokeLinecap="butt"
                                className="transition-all duration-500"
                              />
                            );
                          })}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                        <span className="font-mono text-2xl font-bold text-[var(--text)] leading-none">
                          {overallAvg}%
                        </span>
                        <span className="text-[10px] font-semibold text-[var(--text-2)] uppercase tracking-wider mt-1">
                          Rata-rata
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 w-full space-y-2.5">
                      {items.map((item) => (
                        <div
                          key={item.key}
                          className="flex items-center justify-between gap-3 text-xs sm:text-sm"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="font-semibold text-[var(--text)] truncate">
                              {item.label}
                            </span>
                          </div>
                          <span className="font-mono font-bold text-[var(--text)] shrink-0">
                            {item.value}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </section>
      </main>

      {/* Footer Pengembang */}
      <footer className="border-t border-[var(--surface-border)] py-6 px-4 text-center text-xs text-[var(--text-2)]">
        Developed by <strong className="text-[var(--text)] font-bold">Nadya Atiqah Adha</strong> | Pendidikan Teknologi Informasi, Universitas Negeri Surabaya
      </footer>

      {/* Modal Informasi Platform (Glass Container + Surface Solid Bacaan) */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setActiveModal(null)}
          />

          <div className="glass relative w-full max-w-2xl p-6 sm:p-8 z-10 max-h-[85vh] overflow-y-auto modal-enter space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--surface-border)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[10px] bg-[var(--red-tint)] text-[var(--red-text)] flex items-center justify-center shrink-0">
                  {activeModal === "about" && <Info className="w-5 h-5" />}
                  {activeModal === "features" && <Sparkles className="w-5 h-5" />}
                  {activeModal === "guide" && <Compass className="w-5 h-5" />}
                  {activeModal === "faq" && <HelpCircle className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-display font-bold text-[var(--text)] text-lg sm:text-xl">
                    {activeModal === "about" && "Tentang ALGORA"}
                    {activeModal === "features" && "Fitur Utama Platform"}
                    {activeModal === "guide" && "Panduan Siswa Langkah demi Langkah"}
                    {activeModal === "faq" && "Pertanyaan yang Sering Diajukan"}
                  </h3>
                  <p className="text-xs text-[var(--text-2)]">
                    {activeModal === "about" && "Latar belakang, tujuan, dan visi pembelajaran"}
                    {activeModal === "features" && "Adaptive Learning, AI Scaffolding, latihan, dan evaluasi"}
                    {activeModal === "guide" && "Alur pengerjaan asesmen untuk siswa"}
                    {activeModal === "faq" && "Penjelasan cara kerja penilaian dan sistem adaptif"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Tutup Jendela"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--red-tint)] rounded-[10px] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeModal === "about" && (
              <div className="space-y-4 text-sm sm:text-base text-[var(--text-2)] leading-[1.65]">
                <div className="surface-solid card-active-edge p-4 space-y-1.5">
                  <h4 className="font-display font-bold text-base text-[var(--text)]">
                    Visi Pembelajaran
                  </h4>
                  <p className="text-sm text-[var(--text-2)]">
                    Mewujudkan evaluasi komputasi yang mendampingi proses berpikir siswa, sehingga asesmen berfungsi sebagai sarana diagnosis pemahaman yang adaptif dan membangun kemandirian bernalar.
                  </p>
                </div>

                <div className="surface-solid p-4 space-y-2">
                  <h4 className="font-display font-bold text-base text-[var(--text)]">
                    Latar Belakang &amp; Tujuan
                  </h4>
                  <p className="text-sm">
                    Setiap siswa memiliki kekuatan dan hambatan yang berbeda pada empat pilar Computational Thinking. ALGORA mengidentifikasi pola kesulitan secara spesifik lalu memberikan penguatan terarah.
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-[var(--text)]">
                    <li>Mengukur Dekomposisi, Pengenalan Pola, Abstraksi, dan Berpikir Algoritmik secara objektif.</li>
                    <li>Menyediakan 5 tahap AI Scaffolding tanpa membocorkan kunci jawaban secara instan.</li>
                    <li>Menyajikan peta diagnostik lengkap bagi guru untuk tindak lanjut kelas.</li>
                  </ul>
                </div>
              </div>
            )}

            {activeModal === "features" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="surface-solid p-4 space-y-2">
                  <Brain className="w-5 h-5 text-[var(--red)]" />
                  <h4 className="font-display font-bold text-[var(--text)] text-base">
                    Adaptive Learning Engine
                  </h4>
                  <p className="text-xs sm:text-sm text-[var(--text-2)]">
                    Menganalisis pola kesalahan pada tiap aspek CT dan menyesuaikan soal berikutnya untuk memperkuat bagian yang masih lemah.
                  </p>
                </div>

                <div className="surface-solid p-4 space-y-2">
                  <Sparkles className="w-5 h-5 text-[var(--gold)]" />
                  <h4 className="font-display font-bold text-[var(--text)] text-base">
                    5-Step AI Scaffolding
                  </h4>
                  <p className="text-xs sm:text-sm text-[var(--text-2)]">
                    Bimbingan bertahap mulai dari Pemantik, Konsep, Struktur, Contoh, hingga Solusi Lengkap berbahasa komunikatif untuk siswa SMK.
                  </p>
                </div>

                <div className="surface-solid p-4 space-y-2">
                  <Layers className="w-5 h-5 text-[var(--red-text)]" />
                  <h4 className="font-display font-bold text-[var(--text)] text-base">
                    Tiga Variasi Tipe Soal
                  </h4>
                  <p className="text-xs sm:text-sm text-[var(--text-2)]">
                    Mendukung Pilihan Ganda, Mengurutkan Langkah interaktif, dan Isian Singkat dengan pengacakan terisolasi per siswa.
                  </p>
                </div>

                <div className="surface-solid p-4 space-y-2">
                  <Trophy className="w-5 h-5 text-[var(--success)]" />
                  <h4 className="font-display font-bold text-[var(--text)] text-base">
                    Diagnostik &amp; Hasil Realtime
                  </h4>
                  <p className="text-xs sm:text-sm text-[var(--text-2)]">
                    Skor ternormalisasi 0–100, status perkembangan per pilar, serta ringkasan analisis AI yang termuat otomatis tanpa refresh.
                  </p>
                </div>
              </div>
            )}

            {activeModal === "guide" && (
              <div className="space-y-3 text-sm">
                {[
                  {
                    step: "1",
                    title: "Masukkan Kode Room",
                    desc: "Ketik kode room latihan yang dibagikan oleh guru (contoh uji coba: DEMO88).",
                  },
                  {
                    step: "2",
                    title: "Lengkapi Identitas",
                    desc: "Isi Nama Lengkap, pilih Kelas, dan masukkan Nomor Absen Anda pada form beranda.",
                  },
                  {
                    step: "3",
                    title: "Kerjakan Soal Satu per Satu",
                    desc: "Baca studi kasus dengan cermat dan pantau sisa waktu di bagian atas layar.",
                  },
                  {
                    step: "4",
                    title: "Gunakan AI Scaffolding Secara Bertahap",
                    desc: "Jika menemui kebuntuan atau jawaban belum tepat, pelajari petunjuk bertahap (penalti 5% per tahap) lalu kirim jawaban ulang.",
                  },
                  {
                    step: "5",
                    title: "Tinjau Profil & Rekomendasi",
                    desc: "Setelah selesai, lihat capaian 4 pilar CT dan strategi belajar yang disarankan sistem.",
                  },
                ].map((st) => (
                  <div
                    key={st.step}
                    className="surface-solid flex items-start gap-3 p-3.5"
                  >
                    <span className="w-8 h-8 rounded-[10px] bg-[var(--red)] text-white font-mono font-bold text-xs flex items-center justify-center shrink-0">
                      {st.step}
                    </span>
                    <div>
                      <h4 className="font-bold text-[var(--text)] text-sm">{st.title}</h4>
                      <p className="text-xs sm:text-sm text-[var(--text-2)] mt-0.5">{st.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeModal === "faq" && (
              <div className="space-y-2.5">
                {faqs.map((f, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div
                      key={idx}
                      className="surface-solid overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="w-full p-4 min-h-[44px] flex items-center justify-between text-left text-sm font-bold text-[var(--text)] hover:bg-[var(--red-tint)] transition cursor-pointer"
                      >
                        <span className="pr-2">{f.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-[var(--text-2)] shrink-0 transition-transform ${
                            isOpen ? "rotate-180 text-[var(--red-text)]" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-4 pt-2 text-xs sm:text-sm text-[var(--text-2)] leading-[1.65] border-t border-[var(--surface-border)]">
                          {f.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 text-right">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="btn-secondary px-5 py-2.5 text-sm cursor-pointer"
              >
                Tutup Jendela
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
