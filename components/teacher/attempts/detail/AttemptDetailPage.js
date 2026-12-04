// components/teacher/attempts/detail/AttemptDetailPage.js
"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Brain,
  CheckCircle2,
  XCircle,
  Sparkles,
} from "lucide-react";

export default function AttemptDetailPage({ params }) {
  const unwrappedParams = use(params);
  const attemptId = unwrappedParams.id;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/teacher/attempts/${attemptId}`);
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [attemptId]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col w-full min-w-0" aria-busy="true" aria-label="Memuat rincian attempt">
        <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="skeleton w-11 h-11" />
            <div className="space-y-2">
              <div className="skeleton h-3.5 w-48" />
              <div className="skeleton h-7 w-56" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-4 glass--accent card-active-edge p-5 space-y-2.5">
              <div className="skeleton h-3.5 w-24" />
              <div className="skeleton h-8 w-20" />
              <div className="skeleton h-3 w-20" />
            </div>
            <div className="sm:col-span-3 glass p-5 space-y-2.5">
              <div className="skeleton h-3.5 w-24" />
              <div className="skeleton h-6 w-28" />
            </div>
            <div className="sm:col-span-3 glass p-5 space-y-2.5">
              <div className="skeleton h-3.5 w-24" />
              <div className="skeleton h-6 w-24" />
            </div>
            <div className="sm:col-span-2 glass p-5 space-y-2.5">
              <div className="skeleton h-3.5 w-16" />
              <div className="skeleton h-5 w-14" />
            </div>
          </div>

          <div className="surface-solid p-6 sm:p-8 space-y-4">
            <div className="skeleton h-6 w-64" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="surface-subtle p-4 space-y-2.5">
                  <div className="skeleton h-4 w-28" />
                  <div className="skeleton h-5 w-24 rounded-full" />
                  <div className="skeleton h-3 w-20" />
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  const attempt = data?.attempt || {};
  const room = data?.room || {};
  const attemptQuestions = data?.attemptQuestions || [];
  const hintLogs = data?.hintLogs || [];
  const adaptive = data?.adaptiveProfile || attempt.adaptive_profile || null;
  const aspectProfiles = adaptive?.aspectProfiles
    ? Object.values(adaptive.aspectProfiles)
    : [];
  const weakAspects = adaptive?.weakAspects || [];
  const hintStageFreq = adaptive?.hintStageFrequency || {};
  const hintStageLabels = {
    1: "Pemantik",
    2: "Konsep",
    3: "Struktur",
    4: "Contoh",
    5: "Solusi Lengkap",
  };
  const ai = attempt.ai_analysis || {};

  return (
    <div className="flex-1 flex flex-col w-full min-w-0">
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href={
              attempt.room_id ? `/teacher/rooms/${attempt.room_id}` : "/teacher/rooms"
            }
            className="btn-secondary min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Kembali ke Room"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-0.5 text-xs">
              <span className="font-bold text-[var(--red-text)]">
                Riwayat Pengerjaan Siswa
              </span>
              <span className="text-[var(--text-2)]">•</span>
              <span className="text-[var(--text-2)]">{attempt.room_title}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text)]">
              {attempt.student_name}
            </h1>
          </div>
        </div>

        {/* KPI Ringkasan */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-4 glass--accent card-active-edge p-5">
            <p className="text-xs font-bold text-[var(--red-text)] uppercase">
              Skor Akhir CT
            </p>
            <p className="font-mono text-3xl font-bold text-[var(--text)] mt-1">
              {attempt.total_score || 0}
              <span className="text-sm font-normal text-[var(--text-2)]"> / 100</span>
            </p>
            <p className="text-xs text-[var(--text-2)] mt-1">
              Status: {attempt.status === "completed" ? "Selesai" : "Aktif"}
            </p>
          </div>

          <div className="sm:col-span-3 glass p-5">
            <p className="text-xs font-bold text-[var(--text-2)] uppercase">
              Kelas &amp; Absen
            </p>
            <p className="text-base font-bold text-[var(--text)] mt-1">
              {attempt.class_name} (No. {attempt.student_absent})
            </p>
            <p className="font-mono text-xs text-[var(--text-2)] mt-1">
              Kode: {room.code || "-"}
            </p>
          </div>

          <div className="sm:col-span-3 glass p-5">
            <p className="text-xs font-bold text-[var(--text-2)] uppercase">
              Perilaku Hint
            </p>
            <p className="text-base font-bold text-[var(--text)] mt-1">
              {attempt.hint_behavior || "Mandiri"}
            </p>
            <p className="font-mono text-xs text-[var(--text-2)] mt-1">
              {hintLogs.length} kali dibuka
            </p>
          </div>

          <div className="sm:col-span-2 glass p-5">
            <p className="text-xs font-bold text-[var(--text-2)] uppercase">
              Selesai
            </p>
            <p className="font-mono text-sm font-bold text-[var(--text)] mt-1">
              {attempt.completed_at
                ? new Date(attempt.completed_at).toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Aktif"}
            </p>
            <p className="font-mono text-xs text-[var(--text-2)] mt-1">
              {attempt.completed_at
                ? new Date(attempt.completed_at).toLocaleDateString("id-ID")
                : "-"}
            </p>
          </div>
        </div>

        {/* Profil Kemampuan & Riwayat Adaptasi */}
        {adaptive && (
          <div className="surface-solid p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--surface-border)] pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text)] flex items-center gap-2">
                  <Brain className="w-5 h-5 text-[var(--red)]" />
                  <span>Profil Kemampuan &amp; Riwayat Adaptasi</span>
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-2)] mt-0.5">
                  Status perkembangan:{" "}
                  <strong className="text-[var(--text)]">{adaptive.progressionLabel}</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className="px-3 py-1 rounded-full font-mono font-bold border"
                  style={{
                    backgroundColor: "var(--success-bg)",
                    color: "var(--success)",
                    borderColor: "var(--success-border)",
                  }}
                >
                  Pulih: {adaptive.scaffoldingRecoveryCount || 0}x
                </span>
                {adaptive.mostUsedHintStageLabel && (
                  <span
                    className="px-3 py-1 rounded-full font-bold"
                    style={{ backgroundColor: "var(--gold)", color: "#2B1A1C" }}
                  >
                    Terbanyak: {adaptive.mostUsedHintStage}. {adaptive.mostUsedHintStageLabel}
                  </span>
                )}
              </div>
            </div>

            {weakAspects.length > 0 && (
              <div className="p-3.5 rounded-[14px] bg-[var(--red-tint)] border border-[var(--glass-accent-border)] flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-[var(--red-text)]">
                  Aspek Membutuhkan Penguatan:
                </span>
                {weakAspects.map((w) => (
                  <span
                    key={w.aspect}
                    className="px-2.5 py-0.5 rounded-full bg-[var(--surface-solid)] border border-[var(--glass-accent-border)] text-[var(--red-text)] font-bold"
                  >
                    {w.label} ({w.errors} salah
                    {w.consecutiveErrors >= 2 ? `, ${w.consecutiveErrors} beruntun` : ""})
                  </span>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {aspectProfiles.map((prof) => {
                const isWeak =
                  prof.trend === "struggling" || prof.trend === "needs_reinforcement";
                return (
                  <div
                    key={prof.aspect}
                    className={`surface-subtle p-4 flex flex-col justify-between space-y-2 ${
                      isWeak ? "card-active-edge" : ""
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <span className="text-xs font-bold text-[var(--text)]">
                          {prof.label}
                        </span>
                        <span className="font-mono text-xs font-bold text-[var(--red-text)]">
                          {prof.accuracyRate}%
                        </span>
                      </div>
                      <span
                        className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border"
                        style={
                          prof.trend === "proficient"
                            ? {
                                backgroundColor: "var(--success-bg)",
                                color: "var(--success)",
                                borderColor: "var(--success-border)",
                              }
                            : prof.trend === "recovering"
                            ? {
                                backgroundColor: "var(--warning-bg)",
                                color: "var(--warning)",
                                borderColor: "var(--warning-border)",
                              }
                            : isWeak
                            ? {
                                backgroundColor: "var(--red-tint)",
                                color: "var(--red-text)",
                                borderColor: "var(--glass-accent-border)",
                              }
                            : {
                                backgroundColor: "var(--surface-solid)",
                                color: "var(--text-2)",
                                borderColor: "var(--surface-border)",
                              }
                        }
                      >
                        {prof.statusLabel}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-2)] space-y-0.5 pt-2 border-t border-[var(--surface-border)] font-mono">
                      <p>
                        Soal: <strong className="text-[var(--text)]">{prof.answered}</strong>
                      </p>
                      <p>
                        Salah: <strong className="text-[var(--red-text)]">{prof.errors}</strong> •
                        Hint: <strong className="text-[var(--text)]">{prof.totalHints}x</strong>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
              {[1, 2, 3, 4, 5].map((step) => (
                <div key={step} className="surface-subtle p-2.5 text-center">
                  <span className="text-[10px] font-bold text-[var(--text-2)] block">
                    {step}. {hintStageLabels[step]}
                  </span>
                  <span className="font-mono text-sm font-bold text-[var(--red-text)]">
                    {hintStageFreq[step] || 0}x
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Diagnostik Intervensi & Interpretasi Gemini AI */}
        {(ai.teacher_diagnostic || ai.difficulty_interpretation) && (
          <div className="glass--accent card-active-edge p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[var(--red)]" />
                <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text)]">
                  Diagnostik Intervensi &amp; Interpretasi Gemini AI
                </h2>
              </div>
              {ai.teacher_diagnostic?.intervention_priority && (
                <span
                  className="px-3 py-1 rounded-full text-xs font-bold uppercase border"
                  style={
                    ai.teacher_diagnostic.intervention_priority === "tinggi"
                      ? {
                          backgroundColor: "var(--red-tint)",
                          color: "var(--red-text)",
                          borderColor: "var(--glass-accent-border)",
                        }
                      : ai.teacher_diagnostic.intervention_priority === "sedang"
                      ? {
                          backgroundColor: "var(--warning-bg)",
                          color: "var(--warning)",
                          borderColor: "var(--warning-border)",
                        }
                      : {
                          backgroundColor: "var(--success-bg)",
                          color: "var(--success)",
                          borderColor: "var(--success-border)",
                        }
                  }
                >
                  Prioritas: {ai.teacher_diagnostic.intervention_priority}
                </span>
              )}
            </div>
            {ai.difficulty_interpretation && (
              <p className="surface-solid p-3.5 text-xs sm:text-sm text-[var(--text)] leading-[1.65]">
                <strong>Interpretasi Pola Kesulitan:</strong> {ai.difficulty_interpretation}
              </p>
            )}
            {ai.teacher_diagnostic?.learning_gap && (
              <p className="text-xs sm:text-sm text-[var(--text)] leading-[1.6]">
                {ai.teacher_diagnostic.learning_gap}
              </p>
            )}
            {ai.teacher_diagnostic?.actionable_steps?.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-bold text-[var(--red-text)]">
                  Rekomendasi Tindak Lanjut:
                </p>
                <ul className="text-xs sm:text-sm text-[var(--text)] list-disc list-inside space-y-0.5">
                  {ai.teacher_diagnostic.actionable_steps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Lembar Riwayat Butir Soal */}
        <div className="surface-solid p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between border-b border-[var(--surface-border)] pb-3">
            <h2 className="font-display text-lg font-bold text-[var(--text)] flex items-center gap-2">
              <Brain className="w-5 h-5 text-[var(--red)]" />
              <span>Riwayat Butir Soal &amp; Keputusan Adaptif</span>
            </h2>
            <span className="font-mono text-xs text-[var(--text-2)] font-medium">
              {attemptQuestions.length} butir disajikan
            </span>
          </div>

          <div className="space-y-4">
            {attemptQuestions.map((aq) => {
              const snap = aq.question_snapshot || {};
              return (
                <div
                  key={aq.id}
                  className={`surface-subtle p-4 space-y-3 ${
                    !aq.is_correct ? "card-active-edge" : ""
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-[10px] bg-[var(--red)] text-white font-mono font-bold text-xs flex items-center justify-center shrink-0">
                        {aq.position}
                      </span>
                      <h3 className="font-display text-sm sm:text-base font-bold text-[var(--text)]">
                        {snap.title || "Soal"}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[var(--surface-solid)] border border-[var(--surface-border)] text-[var(--text-2)]">
                        {aq.aspect?.replace("_", " ")}
                      </span>
                      {aq.had_error_before_retry && aq.is_correct && (
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                          style={{ backgroundColor: "var(--gold)", color: "#2B1A1C" }}
                        >
                          Berhasil Setelah Scaffolding
                        </span>
                      )}
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border"
                        style={
                          aq.is_correct
                            ? {
                                backgroundColor: "var(--success-bg)",
                                color: "var(--success)",
                                borderColor: "var(--success-border)",
                              }
                            : {
                                backgroundColor: "var(--red-tint)",
                                color: "var(--red-text)",
                                borderColor: "var(--glass-accent-border)",
                              }
                        }
                      >
                        {aq.is_correct ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {aq.is_correct
                            ? `Benar (${aq.final_score} Poin)`
                            : "Kurang tepat (0 Poin)"}
                        </span>
                      </span>
                    </div>
                  </div>

                  <p className="surface-solid p-3.5 text-xs sm:text-sm text-[var(--text)] leading-[1.65]">
                    {snap.body}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-[var(--text-2)] pt-1">
                    <div>
                      <span className="font-bold text-[var(--text)]">Jawaban Siswa:</span>{" "}
                      <span className="font-mono font-bold text-[var(--red-text)]">
                        {Array.isArray(aq.student_answer)
                          ? aq.student_answer.join(" -> ")
                          : String(aq.student_answer || "-")}
                      </span>
                    </div>
                    <div>
                      <span className="font-bold text-[var(--text)]">Petunjuk AI:</span>{" "}
                      <span className="font-mono font-bold text-[var(--text)]">
                        {aq.hints_opened || 0} Tahap
                      </span>
                    </div>
                    <div>
                      <span className="font-bold text-[var(--text)]">Alasan Adaptif:</span>{" "}
                      <span>{aq.selection_reason || "-"}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
