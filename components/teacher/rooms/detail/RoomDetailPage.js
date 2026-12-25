// components/teacher/rooms/detail/RoomDetailPage.js
"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ref, onValue } from "firebase/database";
import { rtdb } from "@/lib/firebase";
import {
  ArrowLeft,
  Copy,
  Check,
  Download,
  Power,
  Trash2,
  RefreshCw,
  Eye,
  CheckCircle2,
  Pause,
  Play,
} from "lucide-react";

export default function RoomDetailPage({ params }) {
  const unwrappedParams = use(params);
  const roomId = unwrappedParams.id;
  const router = useRouter();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [lastUpdate, setLastUpdate] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);

  const fetchDetail = async (manual = false) => {
    if (manual) setIsRefreshing(true);
    try {
      const res = await fetch(`/api/teacher/rooms/${roomId}`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setLastUpdate(new Date().toLocaleTimeString("id-ID"));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      if (manual) setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDetail();
    if (rtdb) {
      let isFirst = true;
      const roomRef = ref(rtdb, `rooms/${roomId}`);
      const unsub = onValue(roomRef, () => {
        if (isFirst) {
          isFirst = false;
          return;
        }
        fetchDetail();
      });
      return () => unsub();
    }
    const interval = setInterval(() => {
      fetchDetail();
    }, 15000);
    return () => clearInterval(interval);
  }, [roomId]);

  const copyCode = () => {
    if (!data?.room?.code) return;
    navigator.clipboard.writeText(data.room.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleStatus = async () => {
    if (togglingStatus) return;
    setTogglingStatus(true);
    try {
      const current = data?.room?.status || "open";
      const nextStatus = current === "open" ? "closed" : "open";
      await fetch("/api/teacher/rooms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: roomId, status: nextStatus }),
      });
      await fetchDetail(true);
    } finally {
      setTogglingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Hapus room latihan ini beserta riwayatnya?")) return;
    await fetch(`/api/teacher/rooms?id=${roomId}`, { method: "DELETE" });
    router.push("/teacher/rooms");
  };

  const handleTogglePause = async (attempt) => {
    const action = attempt.is_paused ? "resume" : "pause";
    try {
      const res = await fetch(`/api/teacher/attempts/${attempt.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengubah status jeda");
      fetchDetail(true);
    } catch (err) {
      alert(err.message || "Gagal mengubah status jeda siswa");
    }
  };

  const getElapsedMinutesLabel = (att) => {
    if (!att?.started_at) return "-";
    const endMs = att.completed_at
      ? new Date(att.completed_at).getTime()
      : Date.now();
    const currentPauseMs =
      !att.completed_at && att.is_paused && att.paused_at
        ? Math.max(0, Date.now() - new Date(att.paused_at).getTime())
        : 0;
    const effectiveMs = Math.max(
      0,
      endMs -
        new Date(att.started_at).getTime() -
        Number(att.total_paused_ms || 0) -
        currentPauseMs
    );
    const totalMinutes = Math.floor(effectiveMs / 60000);
    return `${totalMinutes} mnt`;
  };

  const handleDeleteAttempt = async (attempt) => {
    if (!confirm(`Hapus sesi pengerjaan siswa "${attempt.student_name}" dari room ini?`)) return;

    try {
      const res = await fetch(`/api/teacher/attempts/${attempt.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menghapus attempt siswa");
      fetchDetail(true);
    } catch (err) {
      alert(err.message || "Gagal menghapus siswa dari room");
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col w-full min-w-0" aria-busy="true" aria-label="Memuat detail room">
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="skeleton w-11 h-11" />
              <div className="space-y-2">
                <div className="skeleton h-5 w-32 rounded-full" />
                <div className="skeleton h-7 w-64" />
              </div>
            </div>
            <div className="flex gap-2">
              <div className="skeleton h-11 w-28" />
              <div className="skeleton h-11 w-28" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 glass--accent card-active-edge p-6 sm:p-8 space-y-5">
              <div className="skeleton h-4 w-28" />
              <div className="skeleton h-20 w-full rounded-[14px]" />
              <div className="skeleton h-11 w-full" />
            </div>
            <div className="lg:col-span-7 surface-solid p-6 sm:p-8 space-y-4">
              <div className="skeleton h-6 w-40" />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="surface-subtle p-3.5 space-y-2">
                    <div className="skeleton h-3 w-20" />
                    <div className="skeleton h-5 w-24" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const room = data?.room || {};
  const attempts = data?.attempts || [];

  return (
    <div className="flex-1 flex flex-col w-full min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/teacher/rooms"
              className="btn-secondary min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label="Kembali ke Daftar Room"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border"
                  style={
                    room.status === "open"
                      ? {
                          backgroundColor: "var(--success-bg)",
                          color: "var(--success)",
                          borderColor: "var(--success-border)",
                        }
                      : room.status === "draft"
                      ? {
                          backgroundColor: "var(--warning-bg)",
                          color: "var(--warning)",
                          borderColor: "var(--warning-border)",
                        }
                      : {
                          backgroundColor: "var(--danger-bg)",
                          color: "var(--danger)",
                          borderColor: "var(--danger-border)",
                        }
                  }
                >
                  {room.status === "open" ? "Dibuka" : room.status === "draft" ? "Draft" : "Ditutup"}
                </span>
                <span className="text-xs text-[var(--text-2)]">
                  Dibuat{" "}
                  {new Date(room.created_at || Date.now()).toLocaleDateString("id-ID", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  WIB
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text)]">
                {room.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/api/teacher/export/${room.id}`}
              download
              className="btn-secondary inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor CSV</span>
            </a>
            <button
              type="button"
              onClick={toggleStatus}
              disabled={togglingStatus}
              className="btn-primary inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              style={
                room.status === "open"
                  ? {
                      backgroundColor: "#B4161B",
                      color: "#FFFFFF",
                    }
                  : {
                      backgroundColor: "#146C37",
                      color: "#FFFFFF",
                    }
              }
            >
              <Power className="w-4 h-4" />
              <span>{room.status === "open" ? "Tutup Room" : "Buka Room"}</span>
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="btn-secondary min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--red-text)] cursor-pointer"
              title="Hapus Room"
              aria-label="Hapus Room"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Grid Asimetris: Kartu Kode Kaca Aksen (5) + Parameter Solid (7) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 glass--accent card-active-edge p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[var(--red-text)] uppercase tracking-wider">
                  Kode Bergabung
                </span>
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border"
                  style={{
                    backgroundColor: "var(--success-bg)",
                    color: "var(--success)",
                    borderColor: "var(--success-border)",
                  }}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{room.status === "open" ? "Aktif" : "Terkunci"}</span>
                </span>
              </div>
              <p className="text-4xl sm:text-5xl font-bold font-mono tracking-wider text-[var(--text)] text-center py-4 bg-[var(--surface-solid)] rounded-[14px] border border-[var(--surface-border)]">
                {room.code}
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={copyCode}
                className="btn-primary w-full px-4 text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? "Kode Berhasil Disalin" : "Salin Kode Room"}</span>
              </button>
              <p className="text-xs text-[var(--text-2)] text-center leading-[1.6]">
                Siswa memasukkan kode ini di halaman beranda ALGORA untuk mulai mengerjakan.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 surface-solid p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-lg font-bold text-[var(--text)] border-b border-[var(--surface-border)] pb-3">
              Parameter Latihan
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div className="surface-subtle p-3.5">
                <p className="text-[var(--text-2)] text-[11px]">Soal per Siswa</p>
                <p className="font-mono text-base font-bold text-[var(--text)] mt-1">
                  {room.question_count || 5} Soal
                </p>
              </div>

              <div className="surface-subtle p-3.5">
                <p className="text-[var(--text-2)] text-[11px]">Pool Tersedia</p>
                <p className="font-mono text-base font-bold text-[var(--red-text)] mt-1">
                  {room.pool_count || 0} Butir
                </p>
              </div>

              <div className="surface-subtle p-3.5">
                <p className="text-[var(--text-2)] text-[11px]">Durasi</p>
                <p className="font-mono text-base font-bold text-[var(--text)] mt-1">
                  {room.duration_minutes ? `${room.duration_minutes} Menit` : "Tanpa Batas"}
                </p>
              </div>

              <div className="surface-subtle p-3.5">
                <p className="text-[var(--text-2)] text-[11px]">Metode Pemilihan</p>
                <p className="text-xs font-bold text-[var(--text)] mt-1">
                  {room.adaptive_enabled !== false ? "Adaptif (Pola & Aspek)" : "Acak Reguler"}
                </p>
              </div>

              <div className="surface-subtle p-3.5">
                <p className="text-[var(--text-2)] text-[11px]">AI Scaffolding</p>
                <p className="text-xs font-bold text-[var(--red-text)] mt-1">
                  {room.hints_enabled !== false
                    ? `Aktif (Maks ${room.max_hints_per_question || 5} Tahap)`
                    : "Mati"}
                </p>
              </div>

              <div className="surface-subtle p-3.5">
                <p className="text-[var(--text-2)] text-[11px]">Navigasi Soal</p>
                <p className="text-xs font-bold text-[var(--text)] mt-1">
                  {room.allow_back ? "Boleh Kembali" : "Hanya Maju"}
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between text-xs text-[var(--text-2)] border-t border-[var(--surface-border)]">
              <span className="font-bold text-[var(--text)] font-mono">
                Total Peserta: {attempts.length} Siswa
              </span>
              <span>
                Status Akses: {room.status === "open" ? "Menerima Siswa" : "Dikunci"}
              </span>
            </div>
          </div>
        </div>

        {/* Tabel Live Monitor */}
        <div className="surface-solid p-6 sm:p-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-[var(--text)]">
                  Pemantauan Peserta Siswa
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--red-tint)] text-[var(--red-text)] text-[11px] font-mono font-bold">
                  Auto-refresh 10s
                </span>
              </div>
              <p className="text-xs text-[var(--text-2)] mt-0.5">
                Daftar peserta yang mengerjakan asesmen pada room ini.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-[var(--text-2)]">Update: {lastUpdate}</span>
              <button
                type="button"
                onClick={() => fetchDetail(true)}
                disabled={isRefreshing}
                className="btn-secondary inline-flex items-center gap-1.5 px-3 text-xs cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
                <span>Segarkan</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[var(--text-2)]">
              <thead
                className="uppercase font-bold text-[10px] tracking-wider border-y border-[var(--surface-border)] text-[var(--text)]"
                style={{ backgroundColor: "var(--table-head)" }}
              >
                <tr>
                  <th className="py-3.5 px-4">Absen</th>
                  <th className="py-3.5 px-4">Nama Siswa</th>
                  <th className="py-3.5 px-4">Kelas</th>
                  <th className="py-3.5 px-4">Status Pengerjaan</th>
                  <th className="py-3.5 px-4">Skor / Hint</th>
                  <th className="py-3.5 px-4">Mulai / Submit</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)] font-medium">
                {attempts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[var(--text-2)]">
                      Belum ada siswa yang masuk ke room ini. Bagikan kode{" "}
                      <span className="font-mono font-bold text-[var(--red-text)]">{room.code}</span>{" "}
                      kepada siswa.
                    </td>
                  </tr>
                ) : (
                  attempts.map((att) => (
                    <tr key={att.id} className="hover:bg-[var(--red-tint)]/35 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-[var(--text)]">
                        {att.student_absent || "-"}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[var(--text)]">
                        {att.student_name}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">{att.class_name || "-"}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className="inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10px] font-bold border"
                          style={
                            att.status === "completed"
                              ? {
                                  backgroundColor: "var(--success-bg)",
                                  color: "var(--success)",
                                  borderColor: "var(--success-border)",
                                }
                              : att.status === "expired"
                              ? {
                                  backgroundColor: "var(--red-tint)",
                                  color: "var(--red-text)",
                                  borderColor: "var(--glass-accent-border)",
                                }
                              : {
                                  backgroundColor: "var(--warning-bg)",
                                  color: "var(--warning)",
                                  borderColor: "var(--warning-border)",
                                }
                          }
                        >
                          {att.status === "completed"
                            ? "Selesai"
                            : att.status === "expired"
                            ? "Kedaluwarsa"
                            : att.is_paused
                            ? "Dijeda"
                            : "Sedang Mengerjakan"}
                        </span>
                        <div className="text-[11px] font-mono font-semibold text-[var(--text)] mt-1">
                          {att.answered_count ?? 0} dari{" "}
                          {att.target_questions ?? data?.room?.question_count ?? 0} soal
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold">
                        <span className="font-mono text-[var(--red-text)] font-bold">
                          {att.total_score || 0}
                        </span>
                        <span className="text-[var(--text-2)] text-[11px] ml-1.5">
                          ({att.hint_behavior || "Mandiri"})
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px]">
                        <div>
                          {new Date(att.started_at).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {att.completed_at
                            ? ` - ${new Date(att.completed_at).toLocaleTimeString("id-ID", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}`
                            : att.is_paused
                            ? " (Dijeda)"
                            : " (Aktif)"}
                        </div>
                        <div className="text-[10px] text-[var(--text-2)]">
                          Durasi: {getElapsedMinutesLabel(att)}
                        </div>
                        <div
                          className={`text-[10px] font-semibold ${
                            (att.tab_leave_count || 0) > 3
                              ? "text-[var(--red-text)]"
                              : "text-[var(--text-2)]"
                          }`}
                        >
                          Keluar Tab: {att.tab_leave_count || 0}x
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {att.status === "in_progress" && (
                            <button
                              type="button"
                              onClick={() => handleTogglePause(att)}
                              className="btn-secondary inline-flex items-center gap-1 px-2.5 text-xs cursor-pointer"
                              title={att.is_paused ? "Lanjutkan pengerjaan siswa" : "Jeda pengerjaan siswa"}
                            >
                              {att.is_paused ? (
                                <>
                                  <Play className="w-3.5 h-3.5 text-[var(--success)]" />
                                  <span>Lanjut</span>
                                </>
                              ) : (
                                <>
                                  <Pause className="w-3.5 h-3.5 text-[var(--warning)]" />
                                  <span>Jeda</span>
                                </>
                              )}
                            </button>
                          )}
                          <Link
                            href={`/teacher/attempts/${att.id}`}
                            className="btn-secondary inline-flex items-center gap-1 px-3 text-xs"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Riwayat</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteAttempt(att)}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--red-text)] hover:bg-[var(--red-tint)] rounded-[10px] transition cursor-pointer"
                            title="Hapus Siswa dari Room Ini"
                            aria-label="Hapus Siswa dari Room Ini"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
