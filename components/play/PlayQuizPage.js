// components/play/PlayQuizPage.js
"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { ref, onValue } from "firebase/database";
import { rtdb } from "@/lib/firebase";
import logoImg from "@/app/logo1.png";
import {
  Clock,
  HelpCircle,
  AlertCircle,
  Sparkles,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function PlayQuizPage({ params }) {
  const unwrappedParams = use(params);
  const attemptId = unwrappedParams.attemptId;
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [attempt, setAttempt] = useState(null);
  const [activeQ, setActiveQ] = useState(null);
  const [answer, setAnswer] = useState("");
  const [orderItems, setOrderItems] = useState([]);

  // Hint & Guided Retry state (5-step AI scaffolding)
  const [hints, setHints] = useState([]);
  const [hintStep, setHintStep] = useState(0);
  const [hintLoading, setHintLoading] = useState(false);
  const [retryFeedback, setRetryFeedback] = useState("");
  const [isPaused, setIsPaused] = useState(false);
  const [pauseReason, setPauseReason] = useState(null);
  const [showOneMinWarning, setShowOneMinWarning] = useState(false);
  const [formNotice, setFormNotice] = useState("");
  const [error, setError] = useState("");

  const fetchStatus = async () => {
    try {
      const res = await fetch(`/api/play?attemptId=${attemptId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (data.isCompleted) {
        router.push(`/result/${attemptId}`);
        return;
      }

      setAttempt(data.attempt);
      setActiveQ(data.activeQuestion);
      setIsPaused(Boolean(data.isPaused));
      setPauseReason(data.pauseReason || null);
      if (typeof data.remainingSeconds === "number") {
        setTimeLeft(data.remainingSeconds);
      }

      if (data.activeQuestion?.type === "ordering" && data.activeQuestion?.options) {
        setOrderItems([...data.activeQuestion.options]);
      } else {
        setAnswer("");
      }

      setHints(data.activeQuestion?.activeHints || []);
      setHintStep(data.activeQuestion?.hintsOpened || 0);
      setFormNotice("");
      setRetryFeedback(
        data.activeQuestion?.needsRetry
          ? "Kurang tepat pada percobaan pertama. Pelajari AI Scaffolding di panel kanan lalu kirim jawaban kembali."
          : ""
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Countdown Timer & Auto Expire
  const [timeLeft, setTimeLeft] = useState(null);

  useEffect(() => {
    if (!attempt?.started_at || !attempt?.duration_minutes || isPaused) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(timer);
          fetch("/api/play", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              attemptId,
              aqId: activeQ?.aqId,
              answer: "EXPIRED_TIME",
              hintsUsed: hintStep,
              forceExpire: true,
            }),
          }).finally(() => {
            router.push(`/result/${attemptId}`);
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [attempt?.started_at, attempt?.duration_minutes, activeQ?.aqId, isPaused]);

  // Notifikasi 1 menit terakhir (muncul maksimal 1x per sesi, tetap konsisten saat refresh)
  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0 || timeLeft > 60 || isPaused) return;
    const storageKey = `algora_1min_warn_${attemptId}`;
    if (typeof window !== "undefined" && !sessionStorage.getItem(storageKey)) {
      sessionStorage.setItem(storageKey, "1");
      setShowOneMinWarning(true);
    }
  }, [timeLeft, isPaused, attemptId]);

  const formatTimer = (seconds) => {
    if (seconds === null) return "Tanpa batas";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  useEffect(() => {
    fetchStatus();

    if (rtdb) {
      let isFirstAttempt = true;
      const attemptRef = ref(rtdb, `attempts/${attemptId}`);
      const unsubAttempt = onValue(attemptRef, (snap) => {
        if (isFirstAttempt) {
          isFirstAttempt = false;
          return;
        }
        const val = snap.val();
        if (val) {
          setIsPaused(Boolean(val.is_paused));
          setPauseReason(val.pause_reason || null);
          if (!val.is_paused) {
            fetchStatus();
          }
        }
      });
      return () => unsubAttempt();
    }

    const roomPoll = setInterval(() => {
      fetch(`/api/play?attemptId=${attemptId}`, { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (data.isCompleted) {
            router.replace(`/result/${attemptId}`);
            return;
          }
          setIsPaused(Boolean(data.isPaused));
          setPauseReason(data.pauseReason || null);
          if (typeof data.remainingSeconds === "number") {
            setTimeLeft((prev) =>
              prev === null || data.isPaused || Math.abs(prev - data.remainingSeconds) > 2
                ? data.remainingSeconds
                : prev
            );
          }
        })
        .catch(() => { });
    }, 15000);

    return () => clearInterval(roomPoll);
  }, [attemptId]);

  useEffect(() => {
    if (!rtdb || !attempt?.room_id) return;
    let isFirstRoom = true;
    const roomRef = ref(rtdb, `rooms/${attempt.room_id}`);
    const unsubRoom = onValue(roomRef, (snap) => {
      if (isFirstRoom) {
        isFirstRoom = false;
        return;
      }
      const val = snap.val();
      if (val && val.status && val.status !== "open") {
        fetchStatus();
      }
    });
    return () => unsubRoom();
  }, [attempt?.room_id]);

  // Deteksi siswa keluar halaman / pindah tab saat mengerjakan
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) return;
      if (loading || isPaused || attempt?.status !== "in_progress") return;

      fetch("/api/play", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId, action: "tab_leave" }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data?.isPaused) {
            setIsPaused(true);
            setPauseReason(data.pauseReason || "tab_leave_limit");
          }
        })
        .catch(() => {});
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [attemptId, loading, isPaused, attempt?.status]);

  // Request 5-Step Scaffolding Hint
  const handleRequestHint = async () => {
    if (hintStep >= (attempt?.max_hints_per_question || 5) || hintLoading || !activeQ) return;
    const nextStep = hintStep + 1;
    setHintLoading(true);
    setFormNotice("");

    try {
      const res = await fetch("/api/ai/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          questionId: activeQ.questionId,
          requestedStep: nextStep,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setHints(data.hints);
      setHintStep(nextStep);
    } catch (err) {
      setFormNotice("Gagal memuat petunjuk: " + err.message);
    } finally {
      setHintLoading(false);
    }
  };

  // Submit Answer
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeQ || submitting) return;

    let finalAnswer = answer;
    if (activeQ.type === "ordering") {
      finalAnswer = orderItems.map((item) => item.key);
    }

    if (!finalAnswer || (Array.isArray(finalAnswer) && finalAnswer.length === 0)) {
      setFormNotice("Silakan pilih atau isi jawaban terlebih dahulu sebelum mengirim.");
      return;
    }

    setSubmitting(true);
    setFormNotice("");
    try {
      const res = await fetch("/api/play", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          aqId: activeQ.aqId,
          answer: finalAnswer,
          hintsUsed: hintStep,
        }),
      });
      const data = await res.json();

      if (data.completed) {
        router.push(data.redirectUrl || `/result/${attemptId}`);
      } else if (data.needsRetry) {
        setRetryFeedback(
          data.message ||
          "Kurang tepat. Pelajari petunjuk AI Scaffolding berikut, lalu coba kerjakan kembali!"
        );
        if (Array.isArray(data.hints)) {
          setHints(data.hints);
        }
        if (data.autoHintStep) {
          setHintStep(data.autoHintStep);
        }
      } else {
        setRetryFeedback("");
        await fetchStatus();
      }
    } catch (err) {
      setFormNotice("Terjadi kesalahan saat mengirim jawaban. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  const moveOrder = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= orderItems.length) return;
    const updated = [...orderItems];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);
    setOrderItems(updated);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col w-full min-w-[360px]" aria-busy="true" aria-label="Memuat soal kuis">
        <header className="sticky top-0 z-20 px-3 sm:px-6 pt-3">
          <div className="glass max-w-6xl mx-auto px-4 py-3 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="skeleton w-9 h-9" />
                <div className="space-y-1.5">
                  <div className="skeleton h-4 w-44" />
                  <div className="skeleton h-3 w-28" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="skeleton h-8 w-20 rounded-full" />
                <div className="skeleton h-8 w-20 rounded-full" />
              </div>
            </div>
            <div className="skeleton h-1.5 w-full rounded-full" />
          </div>
        </header>

        <main className="flex-1 max-w-6xl mx-auto w-full px-3 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 surface-solid card-active-edge p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <div className="skeleton h-6 w-32 rounded-full" />
              <div className="skeleton h-4 w-48" />
            </div>
            <div className="skeleton h-7 w-3/4" />
            <div className="surface-subtle p-5 space-y-2.5">
              <div className="skeleton h-4 w-full" />
              <div className="skeleton h-4 w-11/12" />
              <div className="skeleton h-4 w-4/5" />
            </div>
            <div className="space-y-2.5">
              <div className="skeleton h-12 w-full" />
              <div className="skeleton h-12 w-full" />
              <div className="skeleton h-12 w-full" />
              <div className="skeleton h-12 w-full" />
            </div>
            <div className="pt-4 border-t border-[var(--surface-border)] flex justify-between">
              <div className="skeleton h-11 w-36" />
              <div className="skeleton h-11 w-44" />
            </div>
          </section>

          <aside className="lg:col-span-4 glass p-5 sm:p-6 space-y-4">
            <div className="flex justify-between items-center">
              <div className="skeleton h-5 w-40" />
              <div className="skeleton h-4 w-16" />
            </div>
            <div className="skeleton h-1.5 w-full rounded-full" />
            <div className="skeleton h-10 w-full" />
            <div className="skeleton h-11 w-full" />
          </aside>
        </main>
      </div>
    );
  }

  if (error || !activeQ) {
    return (
      <div className="flex-1 max-w-lg mx-auto p-6 text-center flex items-center justify-center">
        <div className="surface-solid p-6 space-y-2">
          <AlertCircle className="w-6 h-6 text-[var(--red-text)] mx-auto" />
          <p className="text-[var(--red-text)] text-sm font-semibold">
            {error || "Sesi tidak ditemukan atau telah berakhir."}
          </p>
        </div>
      </div>
    );
  }

  const totalQuestions = attempt?.total_questions || 8;
  const currentPos = activeQ.position || 1;
  const progressPct = Math.min(100, Math.round((currentPos / totalQuestions) * 100));
  const maxHints = attempt?.max_hints_per_question || 5;

  const aspectLabels = {
    decomposition: "Dekomposisi",
    pattern_recognition: "Pengenalan Pola",
    abstraction: "Abstraksi",
    algorithmic: "Berpikir Algoritmik",
  };

  const stageLabels = {
    pemantik: "Pemantik",
    konsep: "Konsep",
    struktur: "Struktur",
    contoh: "Contoh",
    solusi_lengkap: "Solusi Lengkap",
    penjelasan: "Solusi Lengkap",
  };

  return (
    <div className="min-h-screen flex flex-col w-full min-w-[360px]">
      {/* Header Kaca */}
      <header className="sticky top-0 z-20 px-3 sm:px-6 pt-3">
        <div className="glass max-w-6xl mx-auto px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={logoImg.src}
                alt="Logo ALGORA"
                className="w-9 h-9 shrink-0 rounded-[10px] object-cover"
              />
              <div className="min-w-0">
                <h1 className="font-display text-sm sm:text-base font-bold text-[var(--text)] truncate">
                  {attempt?.room_title || "Room Latihan ALGORA"}
                </h1>
                <p className="text-xs text-[var(--text-2)] truncate">
                  {attempt?.student_name} ({attempt?.class_name})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-bold border"
                style={
                  timeLeft !== null && timeLeft <= 180
                    ? {
                      backgroundColor: "var(--red-tint)",
                      color: "var(--red-text)",
                      borderColor: "var(--glass-accent-border)",
                    }
                    : {
                      backgroundColor: "var(--surface-solid)",
                      color: "var(--text)",
                      borderColor: "var(--surface-border)",
                    }
                }
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{formatTimer(timeLeft)}</span>
              </div>

              <div className="text-xs font-mono font-bold text-[var(--text)] bg-[var(--surface-solid)] border border-[var(--surface-border)] px-3 py-1.5 rounded-full whitespace-nowrap">
                {currentPos} / {totalQuestions} soal
              </div>

              <ThemeToggle compact />
            </div>
          </div>

          {/* Progress Bar Tipis 6px */}
          <div className="flex items-center gap-3">
            <div className="progress-track flex-1">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <span className="text-[11px] font-mono font-bold text-[var(--text-2)] whitespace-nowrap">
              {currentPos} dari {totalQuestions} soal
            </span>
          </div>
        </div>
      </header>

      {/* Workspace 12 Kolom Asimetris */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-3 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kartu Soal Utama (Permukaan Solid untuk Bacaan Panjang + Garis Tepi Kiri Merah) */}
        <section className="lg:col-span-8 surface-solid card-active-edge p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-[var(--red-tint)] border border-[var(--glass-accent-border)] text-[var(--red-text)] text-xs font-bold">
              {aspectLabels[activeQ.aspect] || activeQ.aspect}
            </span>
            {activeQ.selectionReason && (
              <span className="text-xs text-[var(--text-2)]">
                {activeQ.selectionReason}
              </span>
            )}
          </div>

          <h2 className="font-display text-xl sm:text-[26px] font-bold text-[var(--text)] leading-snug">
            {activeQ.title}
          </h2>

          <div className="surface-subtle p-4 sm:p-5 text-base sm:text-[17px] text-[var(--text)] leading-[1.7] whitespace-pre-line">
            {activeQ.body}
            {Array.isArray(activeQ.images) && activeQ.images.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
                {activeQ.images.map((src, idx) => (
                  <div
                    key={idx}
                    className="surface-subtle p-2 rounded-[12px] flex items-center justify-center overflow-hidden"
                  >
                    <img
                      src={src}
                      alt={`Gambar soal ${idx + 1}`}
                      className="w-full max-h-64 object-contain rounded-[8px]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {retryFeedback && (
            <div
              role="status"
              className="p-4 rounded-[10px] border text-sm flex items-start gap-2.5"
              style={{
                backgroundColor: "#B4161B",
                borderColor: "#B4161B",
                color: "#FFFFFF",
              }}
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-white" />
              <div className="space-y-0.5">
                <p className="font-bold text-white">Kurang tepat — Kesempatan Pengerjaan Kembali</p>
                <p className="text-white/95 text-xs sm:text-sm leading-[1.6]">
                  {retryFeedback}
                </p>
              </div>
            </div>
          )}

          {formNotice && (
            <div
              role="alert"
              className="p-3.5 rounded-[10px] bg-[var(--warning-bg)] border border-[var(--warning-border)] text-[var(--warning)] text-xs sm:text-sm font-semibold flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formNotice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {activeQ.type === "mcq" && (
              <div className="space-y-2.5">
                {activeQ.options?.map((opt) => {
                  const selected = answer === opt.key;
                  return (
                    <label
                      key={opt.key}
                      onClick={() => setAnswer(opt.key)}
                      className={`flex items-start gap-3 p-4 min-h-[44px] rounded-[10px] border cursor-pointer transition ${selected
                        ? "bg-[var(--red-tint)] border-[var(--red)] card-active-edge"
                        : "bg-[var(--surface-solid)] border-[var(--surface-border)] hover:border-[var(--red)]"
                        }`}
                    >
                      <input
                        type="radio"
                        name="answer"
                        value={opt.key}
                        checked={selected}
                        onChange={() => setAnswer(opt.key)}
                        className="mt-1 accent-[var(--red)]"
                      />
                      <div className="text-sm sm:text-base text-[var(--text)] font-medium leading-[1.6]">
                        <span className="font-mono font-bold text-[var(--red-text)] mr-2">
                          {opt.key}.
                        </span>
                        {opt.text}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            {(activeQ.type === "short_answer" || activeQ.type === "short") && (
              <div>
                <label
                  htmlFor="shortAnswerInput"
                  className="block text-sm font-bold text-[var(--text)] mb-2"
                >
                  Tulis Jawaban Singkat Kamu
                </label>
                <textarea
                  id="shortAnswerInput"
                  rows={2}
                  value={answer}
                  onChange={(e) => {
                    setAnswer(e.target.value);
                    e.target.style.height = "auto";
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 220)}px`;
                  }}
                  placeholder="Ketik jawaban..."
                  style={{ minHeight: "52px", maxHeight: "220px" }}
                  className="input-warm w-full px-4 py-3 text-sm sm:text-base font-medium leading-relaxed resize-none overflow-y-auto break-words whitespace-pre-wrap"
                  required
                />
              </div>
            )}

            {activeQ.type === "ordering" && (
              <div className="space-y-2.5">
                <p className="text-sm font-bold text-[var(--text)]">
                  Susun urutan tahapan yang benar:
                </p>
                {orderItems.map((item, idx) => (
                  <div
                    key={item.key}
                    className="surface-subtle flex items-center justify-between gap-3 p-3 rounded-[10px] text-sm font-medium"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-[10px] bg-[var(--red)] text-white flex items-center justify-center font-mono font-bold text-xs shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-[var(--text)] leading-[1.5]">{item.text}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveOrder(idx, idx - 1)}
                        aria-label={`Pindahkan langkah ${idx + 1} ke atas`}
                        className="btn-secondary min-w-[44px] min-h-[44px] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderItems.length - 1}
                        onClick={() => moveOrder(idx, idx + 1)}
                        aria-label={`Pindahkan langkah ${idx + 1} ke bawah`}
                        className="btn-secondary min-w-[44px] min-h-[44px] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-4 border-t border-[var(--surface-border)] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setFormNotice(
                    attempt?.allow_back
                      ? "Fitur navigasi kembali aktif."
                      : "Navigasi kembali dikunci untuk menjaga alur evaluasi adaptif."
                  );
                }}
                className="btn-secondary px-4 text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Soal Sebelumnya</span>
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary px-6 text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-55"
              >
                <span>{submitting ? "Memeriksa..." : "Kirim Jawaban & Lanjut"}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </section>

        {/* Panel Kaca AI Scaffolding Tutor (4 col) */}
        <aside className="lg:col-span-4 glass p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--gold)]" />
              <h3 className="font-display text-base font-bold text-[var(--text)]">
                AI Scaffolding Tutor
              </h3>
            </div>
            <span className="text-xs font-mono font-bold text-[var(--text-2)]">
              {hintStep} / {maxHints} tahap
            </span>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${Math.round((hintStep / maxHints) * 100)}%` }}
            />
          </div>

          <p className="text-xs text-[var(--text-2)] leading-[1.6]">
            Gunakan bantuan bertahap saat menemui kebuntuan. Tiap tahap mengurangi bobot poin soal sebesar <span className="font-mono font-bold text-[var(--red-text)]">3%</span>.
          </p>

          {hints.length > 0 && (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {hints.map((h) => {
                const stageColors = {
                  1: { bg: "var(--hint-1-bg)", text: "var(--hint-text)", badgeBg: "rgba(0,0,0,0.12)" },
                  2: { bg: "var(--hint-2-bg)", text: "var(--hint-text)", badgeBg: "rgba(0,0,0,0.12)" },
                  3: { bg: "var(--hint-3-bg)", text: "var(--hint-text)", badgeBg: "rgba(0,0,0,0.12)" },
                  4: { bg: "var(--hint-4-bg)", text: "var(--hint-text)", badgeBg: "rgba(0,0,0,0.12)" },
                  5: { bg: "var(--hint-5-bg)", text: "var(--hint-text)", badgeBg: "rgba(0,0,0,0.12)" },
                };
                const style = stageColors[h.step] || stageColors[1];

                return (
                  <div
                    key={h.step}
                    className="p-3.5 rounded-[12px] space-y-1.5 text-xs border"
                    style={{
                      backgroundColor: style.bg,
                      borderColor: style.bg,
                      color: style.text,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold" style={{ color: style.text }}>
                        Tahap {h.step}: {stageLabels[h.name] || h.name}
                      </span>
                      <span
                        className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: style.badgeBg, color: style.text }}
                      >
                        {h.source === "ai" ? "Gemini AI" : "Aturan Sistem"}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm leading-[1.6]" style={{ color: style.text }}>
                      {h.content}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {attempt?.hints_enabled === false ? (
            <div className="surface-subtle text-center p-3 text-xs text-[var(--text-2)]">
              Bantuan AI Scaffolding dinonaktifkan pada room ini.
            </div>
          ) : hintStep < maxHints ? (
            <button
              type="button"
              onClick={handleRequestHint}
              disabled={hintLoading}
              className="btn-secondary w-full px-4 text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
            >
              <HelpCircle className="w-4 h-4 text-[var(--red-text)]" />
              <span>
                {hintLoading
                  ? "Menyusun Petunjuk..."
                  : `Minta Petunjuk ${hintStep + 1} (${["Pemantik", "Konsep", "Struktur", "Contoh", "Solusi Lengkap"][hintStep] ||
                  "Lanjutan"
                  })`}
              </span>
            </button>
          ) : (
            <div className="surface-subtle text-center p-3 text-xs text-[var(--text-2)] font-semibold">
              Seluruh 5 tahap petunjuk telah dibuka.
            </div>
          )}
        </aside>
      </main>

      {showOneMinWarning && !isPaused && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-lg animate-bounce"
          role="alert"
          aria-live="assertive"
        >
          <div className="rounded-[14px] px-4 py-3.5 shadow-2xl border-2 border-[var(--red)] bg-[var(--red)] text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xl shrink-0">⏳</span>
              <div>
                <p className="text-xs sm:text-sm font-extrabold uppercase tracking-wide">
                  Waktu Pengerjaan Tinggal 1 Menit!
                </p>
                <p className="text-[11px] opacity-95">
                  Segera periksa dan kirimkan jawaban Anda sebelum waktu habis.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowOneMinWarning(false)}
              className="px-3 py-1.5 rounded-[8px] bg-white text-[var(--red-text)] text-xs font-bold shrink-0 cursor-pointer hover:opacity-90 transition"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}

      {isPaused && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Sesi Dijeda oleh Guru"
        >
          <div
            className="glass max-w-md w-full p-6 text-center space-y-3"
            style={
              pauseReason === "tab_leave_limit"
                ? {
                    backgroundColor: "#B4161B",
                    borderColor: "#B4161B",
                    color: "#FFFFFF",
                  }
                : undefined
            }
          >
            <div
              className="w-12 h-12 mx-auto rounded-full border flex items-center justify-center font-bold text-lg"
              style={
                pauseReason === "tab_leave_limit"
                  ? {
                      backgroundColor: "rgba(255,255,255,0.18)",
                      borderColor: "rgba(255,255,255,0.4)",
                      color: "#FFFFFF",
                    }
                  : {
                      backgroundColor: "var(--warning-bg)",
                      borderColor: "var(--warning-border)",
                      color: "var(--warning)",
                    }
              }
            >
              {pauseReason === "tab_leave_limit" ? "⚠" : "⏸"}
            </div>
            <h2
              className="font-display text-lg font-bold"
              style={{ color: pauseReason === "tab_leave_limit" ? "#FFFFFF" : "var(--text)" }}
            >
              {pauseReason === "tab_leave_limit"
                ? "Peringatan: Terdeteksi Keluar Halaman (>3x)"
                : "Halaman Anda Sedang Dijeda oleh Guru"}
            </h2>
            <p
              className="text-xs sm:text-sm leading-relaxed"
              style={{ color: pauseReason === "tab_leave_limit" ? "rgba(255,255,255,0.95)" : "var(--text-2)" }}
            >
              {pauseReason === "tab_leave_limit"
                ? "Anda terdeteksi meninggalkan halaman pengerjaan lebih dari 3 kali. Sesi dan waktu Anda dijeda otomatis. Silakan hubungi guru untuk mengizinkan Anda melanjutkan pengerjaan."
                : "Waktu pengerjaan Anda dihentikan sementara. Anda dapat melanjutkan pengerjaan dengan sisa waktu yang ada setelah guru mengaktifkan kembali sesi Anda."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
