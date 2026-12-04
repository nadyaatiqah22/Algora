// components/result/ResultQuizPage.js
"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import logoImg from "@/app/logo1.png";
import {
  Award,
  Brain,
  CheckCircle2,
  XCircle,
  Home,
  Sparkles,
  AlertCircle,
  Loader2,
  Compass,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function ResultQuizPage({ params }) {
  const unwrappedParams = use(params);
  const attemptId = unwrappedParams.attemptId;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [isAiGenerating, setIsAiGenerating] = useState(false);

  const fetchResult = async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true);
      const res = await fetch(`/api/play?attemptId=${attemptId}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);

      const att = json.attempt;
      setData(att);

      const hasAi = Boolean(att?.ai_analysis && att.ai_analysis.headline);
      setIsAiGenerating(!hasAi);

      return hasAi;
    } catch (err) {
      if (!isBackground) setError(err.message);
      return false;
    } finally {
      if (!isBackground) setLoading(false);
    }
  };

  useEffect(() => {
    let timer = null;
    let isSubscribed = true;

    async function init() {
      const hasAi = await fetchResult(false);
      if (!hasAi && isSubscribed) {
        timer = setInterval(async () => {
          const finished = await fetchResult(true);
          if (finished && timer) {
            clearInterval(timer);
          }
        }, 2500);
      }
    }

    init();

    return () => {
      isSubscribed = false;
      if (timer) clearInterval(timer);
    };
  }, [attemptId]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col w-full min-w-[360px]" aria-busy="true" aria-label="Memuat hasil asesmen">
        <header className="sticky top-0 z-20 px-3 sm:px-6 pt-3">
          <div className="glass max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="skeleton w-8 h-8" />
              <div className="skeleton h-5 w-24" />
            </div>
            <div className="flex items-center gap-2">
              <div className="skeleton h-11 w-24" />
              <div className="skeleton h-11 w-24" />
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-5xl mx-auto w-full px-3 sm:px-6 py-8 space-y-6">
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 glass card-active-edge p-6 sm:p-8 space-y-4">
              <div className="skeleton h-6 w-36 rounded-full" />
              <div className="skeleton h-8 w-56" />
              <div className="skeleton h-4 w-72" />
            </div>
            <div className="lg:col-span-5 glass--accent p-6 flex items-center justify-between gap-4">
              <div className="space-y-2.5">
                <div className="skeleton h-4 w-24" />
                <div className="skeleton h-10 w-28" />
                <div className="skeleton h-4 w-32" />
              </div>
              <div className="skeleton w-24 h-24 rounded-full" />
            </div>
          </section>

          <section className="surface-solid p-6 sm:p-8 space-y-5">
            <div className="skeleton h-6 w-64" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="surface-subtle p-4 space-y-3">
                  <div className="flex justify-between">
                    <div className="skeleton h-4 w-32" />
                    <div className="skeleton h-4 w-12" />
                  </div>
                  <div className="skeleton h-1.5 w-full rounded-full" />
                  <div className="skeleton h-3 w-28" />
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center max-w-md mx-auto">
        <div className="surface-solid p-6 space-y-4">
          <AlertCircle className="w-7 h-7 text-[var(--red-text)] mx-auto" />
          <p className="text-[var(--red-text)] font-bold text-sm">
            {error || "Data hasil tidak ditemukan."}
          </p>
          <Link href="/" className="btn-primary inline-flex items-center justify-center px-5 text-sm">
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  const aspects = data.aspect_scores || {};
  const aspectProfiles = data.adaptive_profile?.aspectProfiles || {};
  const progressionLabel = data.adaptive_profile?.progressionLabel || null;
  const ai = data.ai_analysis;
  const hasAiLoaded = Boolean(ai && ai.headline);
  const score = Number(data.total_score || 0);
  const isPassing = score >= 70;
  const isHighAchiever = score >= 80;

  return (
    <div className="min-h-screen flex flex-col w-full min-w-[360px]">
      {/* Header Kaca */}
      <header className="sticky top-0 z-20 px-3 sm:px-6 pt-3">
        <div className="glass max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-h-[44px]">
            <img
              src={logoImg.src}
              alt="Logo ALGORA"
              className="w-8 h-8 rounded-[10px] object-cover shrink-0"
            />
            <span className="font-display font-bold text-lg text-[var(--text)]">
              ALGORA
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="btn-secondary px-3.5 text-xs sm:text-sm inline-flex items-center gap-1.5"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Beranda</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-3 sm:px-6 py-8 space-y-6">
        {/* Ringkasan Asimetris (12 Kolom): Identitas (7) + Kartu Skor Kaca Aksen (5) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 glass card-active-edge p-6 sm:p-8 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                  style={
                    data.status === "completed"
                      ? {
                          backgroundColor: "var(--success-bg)",
                          color: "var(--success)",
                          border: "1px solid var(--success-border)",
                        }
                      : {
                          backgroundColor: "var(--red-tint)",
                          color: "var(--red-text)",
                          border: "1px solid var(--glass-accent-border)",
                        }
                  }
                >
                  {data.status === "completed" ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {data.status === "completed"
                      ? "Asesmen Selesai"
                      : data.status === "expired"
                      ? "Waktu Habis"
                      : "Room Ditutup Guru"}
                  </span>
                </span>

                {isHighAchiever && (
                  <span
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold"
                    style={{ backgroundColor: "var(--gold)", color: "#2B1A1C" }}
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Capaian Unggul</span>
                  </span>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-[32px] font-bold text-[var(--text)]">
                {data.student_name}
              </h1>
              <p className="text-sm text-[var(--text-2)]">
                Kelas <strong className="text-[var(--text)]">{data.class_name}</strong> • Absen{" "}
                <span className="font-mono">{data.student_absent}</span> • {data.room_title}
              </p>
            </div>

            {progressionLabel && (
              <div className="pt-3 border-t border-[var(--surface-border)] text-xs text-[var(--text-2)]">
                Status Progres Adaptif:{" "}
                <strong className="text-[var(--text)]">{progressionLabel}</strong>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 glass--accent p-6 flex items-center justify-between gap-5">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--red-text)]">
                Skor Akhir CT
              </p>
              <p className="font-mono text-4xl font-bold text-[var(--text)]">
                {score}
                <span className="text-base font-normal text-[var(--text-2)]"> / 100</span>
              </p>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold">
                {isPassing ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[var(--success)]" />
                    <span className="text-[var(--success)]">
                      {isHighAchiever ? "Baik (Mandiri)" : "Cukup"}
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-[var(--red-text)]" />
                    <span className="text-[var(--red-text)]">Perlu Penguatan</span>
                  </>
                )}
              </div>
              <p className="text-xs text-[var(--text-2)]">
                Gaya Hint: <strong className="text-[var(--text)]">{data.hint_behavior || "Mandiri"}</strong>
              </p>
            </div>

            {/* Ring Progres SVG Sederhana (Tanpa Animasi Berlebih) */}
            <svg className="w-24 h-24 shrink-0" viewBox="0 0 100 100" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="var(--red-tint)"
                strokeWidth="10"
              />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="var(--red)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${Math.round((score / 100) * 264)} 264`}
                transform="rotate(-90 50 50)"
              />
            </svg>
          </div>
        </section>

        {/* Pencapaian 4 Pilar CT (Permukaan Solid) */}
        <section className="surface-solid p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text)] flex items-center gap-2">
              <Brain className="w-5 h-5 text-[var(--red)]" />
              <span>Pencapaian 4 Pilar Computational Thinking</span>
            </h2>
            <span className="text-xs font-mono text-[var(--text-2)]">Skala 0–100%</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.entries(aspects).map(([key, val]) => {
              const prof = aspectProfiles[key];
              const pct = val.percentage || 0;
              const isWeak = prof?.trend === "struggling" || prof?.trend === "needs_reinforcement";
              return (
                <div
                  key={key}
                  className={`surface-subtle p-4 flex flex-col justify-between space-y-3 ${
                    isWeak ? "card-active-edge" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--text)]">{val.label}</span>
                    <span className="text-sm font-mono font-bold text-[var(--red-text)]">
                      {pct}%
                    </span>
                  </div>

                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--text-2)] font-mono">
                      Benar {val.correct} dari {val.total} soal
                    </span>
                    {prof?.statusLabel && (
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                        style={
                          prof.trend === "proficient"
                            ? {
                                backgroundColor: "var(--success-bg)",
                                color: "var(--success)",
                                border: "1px solid var(--success-border)",
                              }
                            : prof.trend === "recovering"
                            ? {
                                backgroundColor: "var(--warning-bg)",
                                color: "var(--warning)",
                                border: "1px solid var(--warning-border)",
                              }
                            : {
                                backgroundColor: "var(--red-tint)",
                                color: "var(--red-text)",
                                border: "1px solid var(--glass-accent-border)",
                              }
                        }
                      >
                        {prof.trend === "proficient" ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : isWeak ? (
                          <XCircle className="w-3 h-3" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        <span>{prof.statusLabel}</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Evaluasi AI CT-Coach (Skeleton Shimmer Halus saat Loading) */}
        {!hasAiLoaded ? (
          <section className="surface-solid p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[10px] bg-[var(--red-tint)] text-[var(--red-text)] flex items-center justify-center">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
                <div>
                  <div className="skeleton h-4 w-44 mb-1.5" />
                  <div className="skeleton h-3 w-60" />
                </div>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-[var(--red-tint)] text-[var(--red-text)]">
                Menyusun Analisis Belajar...
              </span>
            </div>

            <div className="surface-subtle p-4 space-y-2.5">
              <div className="skeleton h-3.5 w-full" />
              <div className="skeleton h-3.5 w-11/12" />
              <div className="skeleton h-3.5 w-3/4" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="surface-subtle p-4 space-y-2">
                <div className="skeleton h-4 w-36" />
                <div className="skeleton h-3 w-full" />
                <div className="skeleton h-3 w-5/6" />
              </div>
              <div className="surface-subtle p-4 space-y-2">
                <div className="skeleton h-4 w-40" />
                <div className="skeleton h-3 w-full" />
                <div className="skeleton h-3 w-4/6" />
              </div>
            </div>
          </section>
        ) : (
          <section className="surface-solid card-active-edge p-6 sm:p-8 space-y-5 modal-enter">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[10px] bg-[var(--red-tint)] text-[var(--red-text)] flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--text)]">
                    Evaluasi &amp; Strategi Belajar
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--text-2)]">
                    {ai.headline || "Analisis Berpikir Komputasional"}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono font-bold px-3 py-1 rounded-full bg-[var(--red-tint)] text-[var(--red-text)]">
                {ai.source === "ai" ? "Gemini AI" : "Analisis Sistem"}
              </span>
            </div>

            <p className="surface-subtle p-4 text-sm sm:text-base text-[var(--text)] leading-[1.65]">
              {ai.summary}
            </p>

            {ai.difficulty_interpretation && (
              <div className="p-4 rounded-[14px] bg-[var(--red-tint)] border border-[var(--glass-accent-border)] text-sm text-[var(--text)] leading-[1.65]">
                <span className="font-bold text-[var(--red-text)] block mb-1">
                  Interpretasi Pola &amp; Letak Kesulitan:
                </span>
                {ai.difficulty_interpretation}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div
                className="p-4 rounded-[14px] border space-y-2"
                style={{
                  backgroundColor: "var(--success-bg)",
                  borderColor: "var(--success-border)",
                }}
              >
                <h3 className="font-bold text-[var(--success)] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Kekuatan Berpikir
                </h3>
                <ul className="space-y-1 text-[var(--text)] list-disc list-inside text-xs sm:text-sm">
                  {ai.strengths?.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="surface-subtle p-4 space-y-2">
                <h3 className="font-bold text-[var(--red-text)] flex items-center gap-1.5">
                  <Compass className="w-4 h-4" /> Rekomendasi Strategi Belajar
                </h3>
                <ul className="space-y-1 text-[var(--text)] list-disc list-inside text-xs sm:text-sm">
                  {(ai.learning_strategies?.length > 0
                    ? ai.learning_strategies
                    : ai.growth_areas
                  )?.map((g, i) => (
                    <li key={i}>{g}</li>
                  ))}
                </ul>
              </div>
            </div>

            {ai.motivation && (
              <p className="text-center text-sm italic text-[var(--text-2)] pt-1">
                &ldquo;{ai.motivation}&rdquo;
              </p>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
