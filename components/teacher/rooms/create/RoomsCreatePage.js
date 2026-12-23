// components/teacher/rooms/create/RoomsCreatePage.js
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckSquare,
  Sparkles,
  Save,
  Info,
  AlertCircle,
} from "lucide-react";

export default function CreateRoomPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [questionCount, setQuestionCount] = useState(5);
  const [duration, setDuration] = useState("");

  const [questions, setQuestions] = useState([]);
  const [selectedPool, setSelectedPool] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);

  const [adaptiveEnabled, setAdaptiveEnabled] = useState(true);
  const [hintsEnabled, setHintsEnabled] = useState(true);
  const [maxHints, setMaxHints] = useState(5);
  const [allowBack, setAllowBack] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showPoolWarningModal, setShowPoolWarningModal] = useState(false);

  useEffect(() => {
    async function loadQuestions() {
      try {
        const res = await fetch("/api/teacher/questions");
        if (res.ok) {
          const data = await res.json();
          const list = data.questions || [];
          setQuestions(list);
          setSelectedPool(list.map((q) => q.id));
        }
      } catch (err) {
        console.error("Gagal memuat bank soal:", err);
      } finally {
        setLoadingQuestions(false);
      }
    }
    loadQuestions();
  }, []);

  const handleSelectAll = () => {
    setSelectedPool(questions.map((q) => q.id));
  };

  const handleDeselectAll = () => {
    setSelectedPool([]);
  };

  const toggleSelectQuestion = (id) => {
    if (selectedPool.includes(id)) {
      setSelectedPool(selectedPool.filter((item) => item !== id));
    } else {
      setSelectedPool([...selectedPool, id]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Judul Room / Sesi Latihan wajib diisi.");
      return;
    }

    const minRequired = Number(questionCount) || 1;
    if (selectedPool.length < minRequired) {
      setShowPoolWarningModal(true);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        question_count: minRequired,
        duration_minutes: duration === "" ? null : Number(duration),
        question_ids: selectedPool,
        adaptive_enabled: adaptiveEnabled,
        hints_enabled: hintsEnabled,
        max_hints_per_question: Number(maxHints),
        allow_back: allowBack,
        status: "open",
      };

      const res = await fetch("/api/teacher/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal membuat room.");

      router.push("/teacher/rooms");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col w-full min-w-0">
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8">
        <div className="mb-6 flex items-center gap-3">
          <Link
            href="/teacher/rooms"
            className="btn-secondary min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Kembali ke Daftar Room"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text)]">
              Buat Room Latihan Baru
            </h1>
            <p className="text-sm text-[var(--text-2)]">
              Tentukan judul, konfigurasi adaptif, dan pilih pool butir soal.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-[10px] bg-[var(--red-tint)] border border-[var(--glass-accent-border)] text-[var(--red-text)] text-xs sm:text-sm font-semibold flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Informasi Utama */}
          <div className="surface-solid card-active-edge p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-lg font-bold text-[var(--text)] flex items-center gap-2 border-b border-[var(--surface-border)] pb-3">
              <Info className="w-4 h-4 text-[var(--red)]" />
              <span>Informasi Utama</span>
            </h2>

            <div className="space-y-4">
              <div>
                <label htmlFor="roomTitle" className="block text-sm font-bold text-[var(--text)] mb-1.5">
                  Judul Room / Sesi Latihan <span className="text-[var(--red-text)]">*</span>
                </label>
                <input
                  id="roomTitle"
                  type="text"
                  placeholder="Misal: Latihan Algoritma & Pola Kelas 11 TKJ"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input-warm w-full px-4 py-2.5 text-sm font-medium"
                  required
                  suppressHydrationWarning
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="questionCount" className="block text-sm font-bold text-[var(--text)] mb-1.5">
                    Jumlah Soal per Siswa
                  </label>
                  <input
                    id="questionCount"
                    type="number"
                    value={questionCount}
                    onChange={(e) => setQuestionCount(e.target.value)}
                    min={1}
                    className="input-warm w-full px-4 py-2.5 text-sm font-mono font-bold"
                    required
                    suppressHydrationWarning
                  />
                  <p className="text-xs text-[var(--text-2)] mt-1">
                    Siswa akan mengerjakan sejumlah soal ini dari pool terpilih.
                  </p>
                </div>

                <div>
                  <label htmlFor="duration" className="block text-sm font-bold text-[var(--text)] mb-1.5">
                    Batas Waktu (Menit)
                  </label>
                  <input
                    id="duration"
                    type="number"
                    placeholder="Kosongkan jika tanpa batas"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    min={1}
                    className="input-warm w-full px-4 py-2.5 text-sm font-mono"
                    suppressHydrationWarning
                  />
                  <p className="text-xs text-[var(--text-2)] mt-1">
                    Kosongkan untuk latihan mandiri tanpa batas waktu.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Pilih Pool Soal */}
          <div className="surface-solid p-6 sm:p-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--surface-border)] pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text)] flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-[var(--red)]" />
                  <span>Pilih Pool Soal</span>
                </h2>
                <p className="text-xs text-[var(--text-2)] mt-0.5">
                  Terpilih:{" "}
                  <span className="font-mono font-bold text-[var(--red-text)]">
                    {selectedPool.length} soal
                  </span>{" "}
                  (Minimal {questionCount || 1} soal)
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="btn-secondary px-3 text-xs cursor-pointer"
                >
                  Pilih Semua
                </button>
                <button
                  type="button"
                  onClick={handleDeselectAll}
                  className="btn-secondary px-3 text-xs cursor-pointer"
                >
                  Batalkan Semua
                </button>
              </div>
            </div>

            {loadingQuestions ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2" aria-busy="true">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="surface-subtle p-3.5 space-y-2">
                    <div className="flex gap-2">
                      <div className="skeleton h-4 w-24 rounded-full" />
                      <div className="skeleton h-4 w-20" />
                    </div>
                    <div className="skeleton h-4 w-3/4" />
                    <div className="skeleton h-3 w-full" />
                  </div>
                ))}
              </div>
            ) : questions.length === 0 ? (
              <p className="text-xs text-[var(--text-2)] py-4 text-center">
                Belum ada bank soal tersedia.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[320px] overflow-y-auto pr-1">
                {questions.map((q) => {
                  const isChecked = selectedPool.includes(q.id);
                  return (
                    <label
                      key={q.id}
                      onClick={() => toggleSelectQuestion(q.id)}
                      className={`flex items-start gap-3 p-3.5 rounded-[10px] border cursor-pointer transition select-none ${
                        isChecked
                          ? "bg-[var(--red-tint)] border-[var(--red)] card-active-edge"
                          : "bg-[var(--surface-subtle)] border-[var(--surface-border)] hover:border-[var(--red)]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="mt-1 accent-[var(--red)] cursor-pointer"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-[var(--surface-solid)] text-[var(--red-text)] border border-[var(--surface-border)]">
                            {q.aspect?.replace("_", " ")}
                          </span>
                          <span className="text-[11px] text-[var(--text-2)] font-semibold">
                            {q.type === "ordering"
                              ? "Mengurutkan"
                              : q.type === "mcq"
                              ? "Pilihan Ganda"
                              : "Isian Singkat"}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-[var(--text)] line-clamp-1">
                          {q.title}
                        </p>
                        <p className="text-xs text-[var(--text-2)] line-clamp-2 leading-tight">
                          {q.body}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Scaffolding & Adaptif */}
          <div className="glass p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-lg font-bold text-[var(--text)] flex items-center gap-2 border-b border-[var(--surface-border)] pb-3">
              <Sparkles className="w-4 h-4 text-[var(--gold)]" />
              <span>Scaffolding &amp; Mesin Adaptif</span>
            </h2>

            <div className="space-y-4 text-sm">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={adaptiveEnabled}
                  onChange={(e) => setAdaptiveEnabled(e.target.checked)}
                  className="mt-1 accent-[var(--red)]"
                />
                <div>
                  <p className="font-bold text-[var(--text)]">Latihan Adaptif Aktif</p>
                  <p className="text-[var(--text-2)] text-xs">
                    Sistem menganalisis pola kesalahan dan memilih aspek penguatan secara dinamis.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hintsEnabled}
                  onChange={(e) => setHintsEnabled(e.target.checked)}
                  className="mt-1 accent-[var(--red)]"
                />
                <div>
                  <p className="font-bold text-[var(--text)]">Aktifkan 5-Step AI Scaffolding</p>
                  <p className="text-[var(--text-2)] text-xs">
                    Siswa mendapat bimbingan bertahap dan kesempatan pengerjaan kembali saat salah.
                  </p>
                </div>
              </label>

              {hintsEnabled && (
                <div className="pl-7 pt-1 space-y-1.5">
                  <label htmlFor="maxHintsSelect" className="block text-xs font-bold text-[var(--text)]">
                    Maksimal Tahap Hint per Soal
                  </label>
                  <select
                    id="maxHintsSelect"
                    value={maxHints}
                    onChange={(e) => setMaxHints(Number(e.target.value))}
                    className="input-warm w-full sm:w-80 px-3.5 py-2 text-xs font-medium"
                  >
                    <option value={5}>5 Langkah (Lengkap: Pemantik s.d Solusi Lengkap)</option>
                    <option value={4}>4 Langkah (Pemantik, Konsep, Struktur, Contoh)</option>
                    <option value={3}>3 Langkah (Pemantik, Konsep, Struktur)</option>
                    <option value={2}>2 Langkah (Pemantik, Konsep)</option>
                    <option value={1}>1 Langkah (Hanya Pemantik)</option>
                  </select>
                </div>
              )}

              <label className="flex items-start gap-3 cursor-pointer pt-2 border-t border-[var(--surface-border)]">
                <input
                  type="checkbox"
                  checked={allowBack}
                  onChange={(e) => setAllowBack(e.target.checked)}
                  className="mt-1 accent-[var(--red)]"
                />
                <div>
                  <p className="font-bold text-[var(--text)]">Bolehkan Kembali ke Soal Sebelumnya</p>
                  <p className="text-[var(--text-2)] text-xs">
                    Default mati untuk menjaga akurasi evaluasi adaptif.
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link href="/teacher/rooms" className="btn-secondary px-5 text-xs sm:text-sm inline-flex items-center">
              Batal
            </Link>
            <button
              type="submit"
              disabled={submitting}
              suppressHydrationWarning
              className="btn-primary px-6 text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-55"
            >
              <Save className="w-4 h-4" />
              <span>{submitting ? "Menyimpan Room..." : "Simpan & Buat Room"}</span>
            </button>
          </div>
        </form>
      </main>

      {showPoolWarningModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Peringatan Jumlah Soal"
        >
          <div className="glass max-w-md w-full p-6 text-center space-y-4 modal-enter">
            <div className="w-12 h-12 mx-auto rounded-full bg-[var(--warning-bg)] border border-[var(--warning-border)] flex items-center justify-center text-[var(--warning)] font-bold text-xl">
              ⚠
            </div>
            <h2 className="font-display text-lg font-bold text-[var(--text)]">
              Jumlah Soal Belum Sesuai
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-2)] leading-relaxed">
              Anda baru memilih <strong>{selectedPool.length}</strong> soal dari target{" "}
              <strong>{Number(questionCount) || 1}</strong> soal yang ditentukan. Harap pilih minimal{" "}
              <strong>{(Number(questionCount) || 1) - selectedPool.length}</strong> soal lagi agar sesuai.
            </p>
            <button
              type="button"
              onClick={() => setShowPoolWarningModal(false)}
              className="btn-primary w-full py-2.5 text-xs font-bold cursor-pointer"
            >
              Oke, Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
