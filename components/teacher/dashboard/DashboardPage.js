// components/teacher/dashboard/DashboardPage.js
"use client";

import { useEffect, useState } from "react";
import {
  Brain,
  AlertTriangle,
  CheckCircle,
  Sparkles,
  PieChart,
  Activity,
  RefreshCw,
  Award,
  ChevronRight,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import Link from "next/link";

export default function TeacherDashboardPage() {
  const [data, setData] = useState({
    rooms: [],
    questions: [],
    attempts: [],
    classes: [],
    attemptQuestions: [],
    hintLogs: [],
  });
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");

  const loadData = async (manual = false) => {
    if (manual) setIsRefreshing(true);
    try {
      const res = await fetch("/api/teacher/data");
      if (res.ok) {
        const d = await res.json();
        setData(d);
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
      }
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
    } finally {
      setLoading(false);
      if (manual) setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      loadData();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const completed = data.attempts?.filter((a) => a.status === "completed") || [];
  const totalCompleted = completed.length;

  const avgScore =
    totalCompleted > 0
      ? Math.round(
          completed.reduce((acc, curr) => acc + (curr.total_score || 0), 0) /
            totalCompleted
        )
      : 0;

  const countBaik = completed.filter((a) => (a.total_score || 0) >= 80).length;
  const countCukup = completed.filter(
    (a) => (a.total_score || 0) >= 70 && (a.total_score || 0) < 80
  ).length;
  const countPerlu = completed.filter((a) => (a.total_score || 0) < 70).length;

  const pctBaik =
    totalCompleted > 0 ? Math.round((countBaik / totalCompleted) * 100) : 0;
  const pctCukup =
    totalCompleted > 0 ? Math.round((countCukup / totalCompleted) * 100) : 0;
  const pctPerlu =
    totalCompleted > 0 ? Math.round((countPerlu / totalCompleted) * 100) : 0;

  const needIntervention = completed.filter((a) => (a.total_score || 0) < 70);

  const aspectAverages = {
    decomposition: 0,
    pattern_recognition: 0,
    abstraction: 0,
    algorithmic: 0,
  };

  if (totalCompleted > 0) {
    const counts = {
      decomposition: 0,
      pattern_recognition: 0,
      abstraction: 0,
      algorithmic: 0,
    };
    completed.forEach((att) => {
      const asp = att.aspect_scores || {};
      for (const k of Object.keys(aspectAverages)) {
        if (asp[k]?.percentage !== undefined) {
          aspectAverages[k] += asp[k].percentage;
          counts[k] += 1;
        }
      }
    });
    for (const k of Object.keys(aspectAverages)) {
      if (counts[k] > 0) {
        aspectAverages[k] = Math.round(aspectAverages[k] / counts[k]);
      }
    }
  }

  const answeredAqs = (data.attemptQuestions || []).filter((aq) => aq.is_answered);
  const aspectMeta = [
    { key: "decomposition", label: "Dekomposisi" },
    { key: "pattern_recognition", label: "Pengenalan Pola" },
    { key: "abstraction", label: "Abstraksi" },
    { key: "algorithmic", label: "Berpikir Algoritmik" },
  ];

  const aspectErrorStats = aspectMeta.map((m) => {
    const items = answeredAqs.filter(
      (aq) => (aq.aspect || aq.question_snapshot?.aspect) === m.key
    );
    const errors = items.filter((aq) => !aq.is_correct).length;
    const retriesRecovered = items.filter(
      (aq) => aq.had_error_before_retry && aq.is_correct
    ).length;
    const errorRate =
      items.length > 0 ? Math.round((errors / items.length) * 100) : 0;
    return {
      ...m,
      total: items.length,
      errors,
      retriesRecovered,
      errorRate,
    };
  });

  const hintStageMeta = [
    { step: 1, name: "Pemantik" },
    { step: 2, name: "Konsep" },
    { step: 3, name: "Struktur" },
    { step: 4, name: "Contoh" },
    { step: 5, name: "Solusi Lengkap" },
  ];

  const hintStageCounts = hintStageMeta.map((st) => {
    const count = (data.hintLogs || []).filter(
      (l) => Number(l.step) === st.step
    ).length;
    return { ...st, count };
  });
  const totalHintEvents = hintStageCounts.reduce((acc, s) => acc + s.count, 0);
  const maxHintStageCount = Math.max(1, ...hintStageCounts.map((s) => s.count));
  const mostUsedHintStage = [...hintStageCounts].sort((a, b) => b.count - a.count)[0];
  const totalRecoveries = answeredAqs.filter(
    (aq) => aq.had_error_before_retry && aq.is_correct
  ).length;
  const topWeakAspect = [...aspectErrorStats].sort((a, b) => b.errors - a.errors)[0];

  if (loading) {
    return (
      <div className="flex-1 flex flex-col w-full min-w-0" aria-busy="true" aria-label="Memuat dashboard analitik">
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="skeleton h-8 w-64" />
              <div className="skeleton h-4 w-80 max-w-full" />
            </div>
            <div className="flex items-center gap-2">
              <div className="skeleton h-9 w-36 rounded-full" />
              <div className="skeleton h-11 w-11" />
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-12 gap-4">
            <div className="col-span-2 lg:col-span-4 glass--accent card-active-edge p-5 space-y-3">
              <div className="skeleton h-3.5 w-32" />
              <div className="skeleton h-9 w-24" />
              <div className="skeleton h-3 w-28" />
            </div>
            <div className="col-span-1 lg:col-span-3 glass p-5 space-y-3">
              <div className="skeleton h-3.5 w-24" />
              <div className="skeleton h-8 w-16" />
              <div className="skeleton h-3 w-20" />
            </div>
            <div className="col-span-1 lg:col-span-3 glass p-5 space-y-3">
              <div className="skeleton h-3.5 w-24" />
              <div className="skeleton h-8 w-16" />
              <div className="skeleton h-3 w-20" />
            </div>
            <div className="col-span-2 lg:col-span-2 glass p-5 space-y-3">
              <div className="skeleton h-3.5 w-20" />
              <div className="skeleton h-8 w-12" />
              <div className="skeleton h-3 w-20" />
            </div>
          </div>

          <section className="surface-solid p-6 space-y-5">
            <div className="flex justify-between items-center">
              <div className="skeleton h-6 w-52" />
              <div className="skeleton h-6 w-32 rounded-full" />
            </div>
            <div className="skeleton h-3 w-full rounded-full" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="surface-subtle p-5 space-y-3">
                  <div className="skeleton h-5 w-28 rounded-full" />
                  <div className="skeleton h-5 w-36" />
                  <div className="skeleton h-8 w-20" />
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col w-full min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Header Dashboard */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text)] flex items-center gap-2.5">
              <Activity className="w-7 h-7 text-[var(--red)]" />
              <span>Dashboard Analitik Guru</span>
            </h1>
            <p className="text-sm text-[var(--text-2)] mt-0.5">
              Pemantauan capaian Computational Thinking, pola kesulitan, dan progres AI Scaffolding
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-bold border"
              style={{
                backgroundColor: "var(--success-bg)",
                color: "var(--success)",
                borderColor: "var(--success-border)",
              }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Sinkron {lastUpdated || "..."}</span>
            </span>
            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={isRefreshing}
              className="btn-secondary px-3 min-w-[44px] min-h-[44px] inline-flex items-center justify-center cursor-pointer"
              title="Perbarui Data Sekarang"
              aria-label="Perbarui Data Sekarang"
            >
              <RefreshCw
                className={`w-4 h-4 ${isRefreshing ? "animate-spin text-[var(--red)]" : ""}`}
              />
            </button>
          </div>
        </div>

        {/* 4 KPI Ringkasan (Kaca Ringkasan + 1 Kartu Utama Aksen) */}
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-4">
          <div className="col-span-2 lg:col-span-4 glass--accent card-active-edge p-5 flex flex-col justify-between">
            <span className="text-xs font-bold text-[var(--red-text)] uppercase tracking-wider">
              Rata-Rata Nilai Kelas
            </span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="font-mono text-3xl sm:text-4xl font-bold text-[var(--text)]">
                {avgScore}
              </span>
              <span className="font-mono text-xs text-[var(--text-2)]">/ 100</span>
            </div>
            <span className="text-xs text-[var(--text-2)] mt-2">
              Dari {totalCompleted} siswa selesai
            </span>
          </div>

          <div className="col-span-1 lg:col-span-3 glass p-5 flex flex-col justify-between">
            <span className="text-xs font-bold text-[var(--text-2)] uppercase tracking-wider">
              Perlu Intervensi
            </span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="font-mono text-3xl font-bold text-[var(--red-text)]">
                {needIntervention.length}
              </span>
              <span className="text-xs text-[var(--text-2)]">siswa</span>
            </div>
            <span className="text-xs text-[var(--red-text)] font-semibold mt-2">
              Nilai akhir &lt; 70
            </span>
          </div>

          <div className="col-span-1 lg:col-span-3 glass p-5 flex flex-col justify-between">
            <span className="text-xs font-bold text-[var(--text-2)] uppercase tracking-wider">
              Bank Soal Aktif
            </span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="font-mono text-3xl font-bold text-[var(--text)]">
                {data.questions?.length || 0}
              </span>
              <span className="text-xs text-[var(--text-2)]">soal</span>
            </div>
            <span className="text-xs text-[var(--text-2)] mt-2">
              4 Aspek CT
            </span>
          </div>

          <div className="col-span-2 lg:col-span-2 glass p-5 flex flex-col justify-between">
            <span className="text-xs font-bold text-[var(--text-2)] uppercase tracking-wider">
              Room Latihan
            </span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="font-mono text-3xl font-bold text-[var(--success)]">
                {data.rooms?.length || 0}
              </span>
              <span className="text-xs text-[var(--text-2)]">room</span>
            </div>
            <span className="text-xs text-[var(--text-2)] mt-2">Adaptif aktif</span>
          </div>
        </div>

        {/* Distribusi Status Siswa */}
        <section className="surface-solid p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--surface-border)] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text)] flex items-center gap-2">
                <PieChart className="w-5 h-5 text-[var(--red)]" />
                <span>Distribusi Status Siswa</span>
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-2)] mt-0.5">
                Pengelompokan penguasaan dari {totalCompleted} siswa yang telah menyelesaikan asesmen
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-[var(--text-2)] bg-[var(--surface-subtle)] px-3 py-1 rounded-full border border-[var(--surface-border)]">
              Auto-update 10 detik
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold text-[var(--text-2)]">
              <span>Komposisi Capaian</span>
              <span className="font-mono">{totalCompleted} Siswa Selesai</span>
            </div>
            <div className="w-full h-3 bg-[var(--red-tint)] rounded-full overflow-hidden flex gap-0.5 p-0.5">
              {pctBaik > 0 && (
                <div
                  style={{ width: `${pctBaik}%`, backgroundColor: "var(--success)" }}
                  className="h-full rounded-l-full transition-all duration-300"
                  title={`Baik: ${countBaik} Siswa (${pctBaik}%)`}
                />
              )}
              {pctCukup > 0 && (
                <div
                  style={{ width: `${pctCukup}%`, backgroundColor: "var(--gold)" }}
                  className="h-full transition-all duration-300"
                  title={`Cukup: ${countCukup} Siswa (${pctCukup}%)`}
                />
              )}
              {pctPerlu > 0 && (
                <div
                  style={{ width: `${pctPerlu}%`, backgroundColor: "var(--danger)" }}
                  className="h-full rounded-r-full transition-all duration-300"
                  title={`Perlu Diperhatikan: ${countPerlu} Siswa (${pctPerlu}%)`}
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div
              className="p-4 sm:p-5 rounded-[12px] border flex flex-col justify-between"
              style={{
                backgroundColor: "rgba(20, 108, 55, 0.14)",
                borderColor: "var(--success-border)",
                boxShadow: "var(--shadow-raised)",
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                    style={{ backgroundColor: "var(--success)", color: "#0A1640" }}
                  >
                    Kategori Mahir
                  </span>
                  <Award className="w-4 h-4 text-[var(--success)]" />
                </div>
                <h3 className="font-display text-base font-bold text-[var(--text)]">
                  Baik (Skor &ge; 80)
                </h3>
                <p className="text-xs text-[var(--text-2)] mt-1">
                  Menguasai pilar CT secara mandiri
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[var(--success-border)] flex items-baseline justify-between">
                <div>
                  <span className="font-mono text-3xl font-bold text-[var(--success)]">
                    {countBaik}
                  </span>
                  <span className="text-xs text-[var(--text-2)] ml-1.5">Siswa</span>
                </div>
                <span className="font-mono text-xs font-bold text-[var(--text)] bg-[var(--surface-solid)] px-2.5 py-0.5 rounded-full border border-[var(--surface-border)]">
                  {pctBaik}%
                </span>
              </div>
            </div>

            <div
              className="p-4 sm:p-5 rounded-[12px] border flex flex-col justify-between"
              style={{
                backgroundColor: "rgba(255, 200, 0, 0.22)",
                borderColor: "var(--warning-border)",
                boxShadow: "var(--shadow-raised)",
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                    style={{ backgroundColor: "#FFC800", color: "#0A1640" }}
                  >
                    Kategori Berkembang
                  </span>
                  <CheckCircle className="w-4 h-4 text-[var(--warning)]" />
                </div>
                <h3 className="font-display text-base font-bold text-[var(--text)]">
                  Cukup (Skor 70–79)
                </h3>
                <p className="text-xs text-[var(--text-2)] mt-1">
                  Memahami konsep dasar dengan bantuan minimal
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[var(--warning-border)] flex items-baseline justify-between">
                <div>
                  <span className="font-mono text-3xl font-bold text-[var(--warning)]">
                    {countCukup}
                  </span>
                  <span className="text-xs text-[var(--text-2)] ml-1.5">Siswa</span>
                </div>
                <span className="font-mono text-xs font-bold text-[var(--text)] bg-[var(--surface-solid)] px-2.5 py-0.5 rounded-full border border-[var(--surface-border)]">
                  {pctCukup}%
                </span>
              </div>
            </div>

            <div
              className="p-4 sm:p-5 rounded-[12px] border flex flex-col justify-between"
              style={{
                backgroundColor: "rgba(180, 22, 27, 0.14)",
                borderColor: "var(--danger-border)",
                boxShadow: "var(--shadow-raised)",
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                    style={{ backgroundColor: "#B4161B", color: "#FFFFFF" }}
                  >
                    Perlu Pendampingan
                  </span>
                  <AlertTriangle className="w-4 h-4 text-[var(--danger)]" />
                </div>
                <h3 className="font-display text-base font-bold text-[var(--text)]">
                  Perlu Diperhatikan (&lt; 70)
                </h3>
                <p className="text-xs text-[var(--text-2)] mt-1">
                  Membutuhkan penguatan aspek &amp; bimbingan
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[var(--danger-border)] flex items-baseline justify-between">
                <div>
                  <span className="font-mono text-3xl font-bold text-[var(--danger)]">
                    {countPerlu}
                  </span>
                  <span className="text-xs text-[var(--text-2)] ml-1.5">Siswa</span>
                </div>
                <span className="font-mono text-xs font-bold text-[var(--text)] bg-[var(--surface-solid)] px-2.5 py-0.5 rounded-full border border-[var(--surface-border)]">
                  {pctPerlu}%
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Grid Asimetris: Rata-Rata 4 Pilar (7 col) + Daftar Siswa Intervensi (5 col) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 surface-solid p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text)]">
                  Rata-Rata Capaian 4 Pilar CT
                </h2>
                <p className="text-xs text-[var(--text-2)]">
                  Persentase penguasaan di seluruh peserta didik
                </p>
              </div>
              <Brain className="w-5 h-5 text-[var(--red)]" />
            </div>

            {(() => {
              const pillarColors = ["#dc2626", "#f59e0b", "#10b981", "#3b82f6"];
              const items = aspectMeta.map((asp, idx) => ({
                ...asp,
                value: Number(aspectAverages[asp.key] || 0),
                color: pillarColors[idx % pillarColors.length],
              }));
              const total = items.reduce((sum, item) => sum + item.value, 0);
              const overallAvg = items.length > 0 ? Math.round(total / items.length) : 0;
              const radius = 56;
              const circumference = 2 * Math.PI * radius;
              let cumulativeOffset = 0;

              return (
                <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
                  <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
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

                  <div className="flex-1 w-full space-y-3">
                    {items.map((item) => (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-3 text-xs sm:text-sm"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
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

            <div className="glass--accent p-4 space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--red)]" />
                <h3 className="text-xs font-bold text-[var(--red-text)] uppercase tracking-wider">
                  Ringkasan Tindak Lanjut Kelas
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text)] leading-[1.6]">
                {topWeakAspect && topWeakAspect.errors > 0
                  ? `Berdasarkan pola jawaban, aspek yang paling sering memerlukan penguatan adalah ${topWeakAspect.label} (${topWeakAspect.errors} kesalahan tercatat, ${topWeakAspect.retriesRecovered} soal pulih setelah bantuan).`
                  : "Penguasaan antar aspek CT relatif merata dan belum menunjukkan hambatan dominan."}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 surface-solid p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[var(--red-text)]" />
                <h2 className="font-display text-lg font-bold text-[var(--text)]">
                  Perlu Perhatian &amp; Intervensi
                </h2>
              </div>
              <p className="text-xs text-[var(--text-2)]">
                Siswa dengan nilai di bawah ambang 70 yang disarankan untuk pendampingan terarah.
              </p>

              <div className="space-y-2.5">
                {needIntervention.length === 0 ? (
                  <div
                    className="p-4 rounded-[14px] border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2"
                    style={{
                      backgroundColor: "var(--success-bg)",
                      color: "var(--success)",
                      borderColor: "var(--success-border)",
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Seluruh siswa telah mencapai nilai &ge; 70.</span>
                  </div>
                ) : (
                  needIntervention.slice(0, 4).map((att) => (
                    <Link
                      key={att.id}
                      href={`/teacher/attempts/${att.id}`}
                      className="surface-subtle card-active-edge p-3 flex items-center justify-between text-xs hover:border-[var(--red)] transition"
                    >
                      <div>
                        <p className="font-bold text-[var(--text)] text-sm">
                          {att.student_name}
                        </p>
                        <p className="text-[11px] text-[var(--text-2)]">
                          Kelas {att.class_name} • Hint: {att.hint_behavior}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-[var(--red-text)] text-base flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" />
                        {att.total_score}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            </div>

            <Link
              href="/teacher/students"
              className="btn-secondary w-full px-4 text-xs sm:text-sm flex items-center justify-center gap-1.5"
            >
              <span>Lihat Riwayat Peserta Didik</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* Pola Kesulitan & Frekuensi Tahapan AI Scaffolding */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 surface-solid p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--surface-border)] pb-3">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text)]">
                  Pola Kesulitan &amp; Pemulihan Aspek
                </h2>
                <p className="text-xs text-[var(--text-2)]">
                  Akumulasi kesalahan butir soal dan keberhasilan setelah dibantu
                </p>
              </div>
              {topWeakAspect && topWeakAspect.errors > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-[var(--red-tint)] border border-[var(--glass-accent-border)] text-[var(--red-text)] text-[11px] font-bold">
                  Fokus: {topWeakAspect.label}
                </span>
              )}
            </div>

            <div className="space-y-3">
              {aspectErrorStats.map((stat) => (
                <div key={stat.key} className="surface-subtle p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--text)]">{stat.label}</span>
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <span className="text-[var(--red-text)] font-bold">
                        {stat.errors} Salah
                      </span>
                      <span className="text-[var(--text-2)]">•</span>
                      <span className="text-[var(--success)] font-bold">
                        {stat.retriesRecovered} Pulih
                      </span>
                      <span className="text-[var(--text-2)]">({stat.total} soal)</span>
                    </div>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.max(stat.total > 0 ? 6 : 0, stat.errorRate)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 surface-solid p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--surface-border)] pb-3">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text)]">
                  Frekuensi Tahapan AI Scaffolding
                </h2>
                <p className="text-xs text-[var(--text-2)]">
                  Distribusi 5 tahap bantuan yang dibuka siswa
                </p>
              </div>
              <span
                className="px-2.5 py-1 rounded-full font-mono text-xs font-bold"
                style={{ backgroundColor: "var(--gold)", color: "#2B1A1C" }}
              >
                {totalHintEvents} Total Hint
              </span>
            </div>

            <div className="space-y-3">
              {hintStageCounts.map((st) => {
                const widthPct =
                  totalHintEvents > 0
                    ? Math.round((st.count / maxHintStageCount) * 100)
                    : 0;
                return (
                  <div key={st.step} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-[var(--text)]">
                        Tahap {st.step}: {st.name}
                      </span>
                      <span className="font-mono font-bold text-[var(--red-text)]">
                        {st.count}x
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${widthPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 grid grid-cols-2 gap-3 text-xs">
              <div className="surface-subtle p-3">
                <span className="text-[10px] font-bold text-[var(--text-2)] uppercase">
                  Tahap Paling Sering
                </span>
                <p className="font-bold text-[var(--text)] mt-0.5">
                  {mostUsedHintStage && mostUsedHintStage.count > 0
                    ? `${mostUsedHintStage.step}. ${mostUsedHintStage.name}`
                    : "Belum Ada"}
                </p>
              </div>
              <div
                className="p-3 rounded-[14px] border"
                style={{
                  backgroundColor: "var(--success-bg)",
                  borderColor: "var(--success-border)",
                }}
              >
                <span className="text-[10px] font-bold text-[var(--success)] uppercase">
                  Berhasil Setelah Dibantu
                </span>
                <p className="font-mono font-bold text-[var(--success)] mt-0.5">
                  {totalRecoveries} Butir Soal
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
