// components/teacher/students/StudentsPage.js
"use client";

import { useEffect, useState } from "react";
import {
  Users,
  Search,
  Trophy,
  History,
  DoorOpen,
  ChevronRight,
  Sparkles,
  ExternalLink,
  X,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";

export default function TeacherStudentsPage() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [activeStudent, setActiveStudent] = useState(null);
  const [successMsg, setSuccessMsg] = useState("");

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const url =
        selectedClass === "all"
          ? "/api/teacher/students"
          : `/api/teacher/students?classId=${encodeURIComponent(selectedClass)}`;

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setStudents(data.students || []);
        if (data.classes) setClasses(data.classes);
      }
    } catch (err) {
      console.error("Gagal memuat riwayat siswa:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [selectedClass]);

  const handleDeleteStudent = async (student) => {
    const confirmText = `Apakah Anda yakin ingin menghapus seluruh riwayat pengerjaan siswa "${student.student_name}" (Kelas ${student.class_name})? Semua attempt dan jawaban kuis siswa ini akan dihapus permanen.`;
    if (!confirm(confirmText)) return;

    try {
      const url = `/api/teacher/students?name=${encodeURIComponent(
        student.student_name
      )}&class=${encodeURIComponent(student.class_name)}`;
      const res = await fetch(url, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus siswa");

      setSuccessMsg(`Riwayat siswa ${student.student_name} berhasil dihapus.`);
      setTimeout(() => setSuccessMsg(""), 3500);
      if (activeStudent?.student_name === student.student_name) {
        setActiveStudent(null);
      }
      fetchStudents();
    } catch (err) {
      alert(err.message || "Terjadi kesalahan saat menghapus");
    }
  };

  const handleDeleteSingleAttempt = async (attemptId) => {
    if (!confirm("Hapus sesi attempt kuis ini dari riwayat siswa?")) return;

    try {
      const res = await fetch(`/api/teacher/attempts/${attemptId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus attempt");

      if (activeStudent) {
        const updatedAttempts = activeStudent.attempts.filter(
          (a) => a.attempt_id !== attemptId
        );
        setActiveStudent({
          ...activeStudent,
          attempts: updatedAttempts,
        });
      }
      fetchStudents();
    } catch (err) {
      alert(err.message || "Gagal menghapus attempt");
    }
  };

  const filteredStudents = students.filter((s) => {
    const term = search.toLowerCase();
    const matchName = s.student_name?.toLowerCase().includes(term);
    const matchClass = s.class_name?.toLowerCase().includes(term);
    const matchAbsent = String(s.student_absent).toLowerCase().includes(term);
    return matchName || matchClass || matchAbsent;
  });

  const totalStudents = students.length;
  const totalCompletedAttempts = students.reduce(
    (acc, s) => acc + (s.completed_attempts || 0),
    0
  );
  const globalAvgScore =
    totalStudents > 0
      ? Math.round(
          students.reduce((acc, s) => acc + (s.average_score || 0), 0) / totalStudents
        )
      : 0;

  return (
    <div className="flex-1 flex flex-col w-full min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text)] flex items-center gap-2.5">
              <Users className="w-7 h-7 text-[var(--red)]" />
              <span>Riwayat Peserta Didik</span>
            </h1>
            <p className="text-sm text-[var(--text-2)] mt-0.5">
              Rekapitulasi progres dan riwayat pengerjaan siswa dari berbagai room
            </p>
          </div>

          <span
            className="text-xs font-mono font-bold px-3.5 py-2 rounded-full inline-flex items-center gap-1.5 self-start sm:self-auto"
            style={{ backgroundColor: "var(--gold)", color: "#2B1A1C" }}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>{totalCompletedAttempts} Sesi Selesai</span>
          </span>
        </div>

        {successMsg && (
          <div
            className="p-3.5 rounded-[14px] border text-xs sm:text-sm font-bold flex items-center justify-between"
            style={{
              backgroundColor: "var(--success-bg)",
              borderColor: "var(--success-border)",
              color: "var(--success)",
            }}
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </span>
            <button
              type="button"
              onClick={() => setSuccessMsg("")}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 3 Kartu KPI (Asimetris 12 Kolom) */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-5 glass--accent card-active-edge p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-[10px] bg-[var(--red)] text-white flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--red-text)] uppercase tracking-wider">
                Total Partisipan Unik
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[var(--text)]">
                {totalStudents}{" "}
                <span className="text-xs font-normal text-[var(--text-2)]">siswa</span>
              </p>
            </div>
          </div>

          <div className="sm:col-span-4 glass p-5 flex items-center gap-4">
            <div
              className="w-12 h-12 rounded-[10px] flex items-center justify-center shrink-0"
              style={{ backgroundColor: "var(--success-bg)", color: "var(--success)" }}
            >
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--text-2)] uppercase tracking-wider">
                Rata-Rata Capaian
              </p>
              <p className="font-mono text-2xl font-bold text-[var(--success)]">
                {globalAvgScore}{" "}
                <span className="text-xs font-normal text-[var(--text-2)]">/ 100</span>
              </p>
            </div>
          </div>

          <div className="sm:col-span-3 glass p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-[10px] bg-[var(--red-tint)] text-[var(--red-text)] flex items-center justify-center shrink-0">
              <History className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--text-2)] uppercase tracking-wider">
                Sesi Selesai
              </p>
              <p className="font-mono text-2xl font-bold text-[var(--text)]">
                {totalCompletedAttempts}
              </p>
            </div>
          </div>
        </div>

        {/* Filter & Tabel */}
        <div className="surface-solid overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[var(--surface-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[var(--text-2)] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  placeholder="Cari nama atau absen..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="input-warm w-full pl-9 pr-3.5 py-2 text-xs font-medium"
                  suppressHydrationWarning
                />
              </div>

              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                aria-label="Filter Kelas"
                className="input-warm px-3 py-2 text-xs font-bold"
                suppressHydrationWarning
              >
                <option value="all">Semua Kelas</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <p className="text-xs font-mono font-semibold text-[var(--text-2)]">
              Menampilkan {filteredStudents.length} dari {students.length} siswa
            </p>
          </div>

          {loading ? (
            <div className="p-5 space-y-3" aria-busy="true" aria-label="Memuat riwayat peserta didik">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="surface-subtle p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="skeleton w-9 h-9" />
                    <div className="space-y-1.5">
                      <div className="skeleton h-4 w-36" />
                      <div className="skeleton h-3 w-20" />
                    </div>
                  </div>
                  <div className="skeleton h-6 w-20 rounded-full" />
                  <div className="skeleton h-6 w-16 rounded-full hidden sm:block" />
                  <div className="skeleton h-5 w-12" />
                  <div className="skeleton h-9 w-24" />
                </div>
              ))}
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="font-display text-base font-bold text-[var(--text)]">
                Belum ada riwayat pengerjaan siswa.
              </p>
              <p className="text-xs text-[var(--text-2)]">
                Riwayat muncul otomatis setelah siswa bergabung ke room asesmen.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-[var(--text-2)]">
                <thead
                  className="text-[var(--text)] font-bold text-[10px] uppercase tracking-wider border-b border-[var(--surface-border)]"
                  style={{ backgroundColor: "var(--table-head)" }}
                >
                  <tr>
                    <th className="py-3.5 px-5">Identitas Siswa</th>
                    <th className="py-3.5 px-4">Kelas</th>
                    <th className="py-3.5 px-4 text-center">Total Room</th>
                    <th className="py-3.5 px-4 text-center">Rata-Rata</th>
                    <th className="py-3.5 px-4 text-center">Tertinggi</th>
                    <th className="py-3.5 px-4">Aktivitas Terakhir</th>
                    <th className="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)] font-medium">
                  {filteredStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-[var(--red-tint)]/35 transition">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-[10px] bg-[var(--red-tint)] text-[var(--red-text)] font-display font-bold text-sm flex items-center justify-center shrink-0">
                            {s.student_name?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-[var(--text)] text-sm block">
                              {s.student_name}
                            </span>
                            <span className="font-mono text-[11px]">
                              Absen: {s.student_absent || "-"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="inline-block whitespace-nowrap px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] text-[var(--text)] font-bold text-xs border border-[var(--surface-border)]">
                          {s.class_name}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1 rounded-full bg-[var(--red-tint)] text-[var(--red-text)] font-mono font-bold text-xs">
                          <DoorOpen className="w-3.5 h-3.5" />
                          <span>{s.attempts?.length || 0} Room</span>
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span
                          className="font-mono font-bold text-sm"
                          style={{
                            color:
                              s.average_score >= 80
                                ? "var(--success)"
                                : s.average_score >= 70
                                ? "var(--warning)"
                                : "var(--red-text)",
                          }}
                        >
                          {s.average_score}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className="font-mono font-bold text-[var(--text)] text-xs px-2.5 py-0.5 rounded-full bg-[var(--surface-subtle)]">
                          {s.highest_score}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-mono text-[11px]">
                        {s.last_activity
                          ? new Date(s.last_activity).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "-"}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setActiveStudent(s)}
                            className="btn-secondary inline-flex items-center gap-1 px-3 text-xs cursor-pointer"
                          >
                            <span>Riwayat</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStudent(s)}
                            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--red-text)] hover:bg-[var(--red-tint)] rounded-[10px] transition cursor-pointer"
                            title="Hapus Seluruh Riwayat Siswa"
                            aria-label="Hapus Seluruh Riwayat Siswa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {activeStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/55" onClick={() => setActiveStudent(null)} />

          <div className="glass relative w-full max-w-2xl p-6 z-10 max-h-[90vh] overflow-y-auto modal-enter space-y-5">
            <div className="flex items-start justify-between pb-4 border-b border-[var(--surface-border)]">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-[10px] bg-[var(--red)] text-white font-display font-bold text-lg flex items-center justify-center">
                  {activeStudent.student_name?.charAt(0)}
                </div>
                <div>
                  <h3 className="font-display font-bold text-[var(--text)] text-lg">
                    {activeStudent.student_name}
                  </h3>
                  <p className="text-xs text-[var(--text-2)]">
                    Kelas {activeStudent.class_name} • Absen{" "}
                    <span className="font-mono">{activeStudent.student_absent}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveStudent(null)}
                aria-label="Tutup Modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] rounded-[10px] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="surface-solid p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[var(--text-2)] uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--red)]" />
                  <span>Profil Penguasaan CT</span>
                </p>
                {activeStudent.progression_label && (
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--red-tint)] text-[var(--red-text)]">
                    {activeStudent.progression_label}
                  </span>
                )}
              </div>

              {activeStudent.weak_aspects?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-bold text-[var(--red-text)]">Fokus Penguatan:</span>
                  {activeStudent.weak_aspects.map((w) => (
                    <span
                      key={w.aspect}
                      className="px-2.5 py-0.5 rounded-full bg-[var(--red-tint)] border border-[var(--glass-accent-border)] text-[var(--red-text)] font-bold"
                    >
                      {w.label}
                    </span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {[
                  { label: "Dekomposisi", val: activeStudent.aspect_scores?.decomposition || 0 },
                  { label: "Pola", val: activeStudent.aspect_scores?.pattern_recognition || 0 },
                  { label: "Abstraksi", val: activeStudent.aspect_scores?.abstraction || 0 },
                  { label: "Algoritmik", val: activeStudent.aspect_scores?.algorithmic || 0 },
                ].map((item, idx) => (
                  <div key={idx} className="surface-subtle p-2.5 text-center">
                    <span className="text-[11px] text-[var(--text-2)] font-semibold block">
                      {item.label}
                    </span>
                    <span className="font-mono text-base font-bold text-[var(--red-text)]">
                      {item.val}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-[var(--text)] text-xs uppercase tracking-wider flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-[var(--red)]" />
                <span>Seluruh Riwayat Room ({activeStudent.attempts?.length || 0})</span>
              </h4>

              {activeStudent.attempts?.length === 0 ? (
                <p className="text-xs text-[var(--text-2)] italic text-center py-4">
                  Belum ada riwayat pengerjaan room.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {activeStudent.attempts.map((att, idx) => (
                    <div
                      key={idx}
                      className="surface-solid p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[var(--text)] text-sm">
                            {att.room_title}
                          </span>
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                            style={
                              att.status === "completed"
                                ? {
                                    backgroundColor: "var(--success-bg)",
                                    color: "var(--success)",
                                    borderColor: "var(--success-border)",
                                  }
                                : {
                                    backgroundColor: "var(--warning-bg)",
                                    color: "var(--warning)",
                                    borderColor: "var(--warning-border)",
                                  }
                            }
                          >
                            {att.status === "completed" ? "Selesai" : att.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-2)] flex flex-wrap items-center gap-2">
                          <span>
                            Hint: <strong>{att.hint_behavior || "Mandiri"}</strong> (
                            <span className="font-mono">{att.hints_used || 0}</span> petunjuk)
                          </span>
                          <span>•</span>
                          <span className="font-mono">
                            {att.started_at
                              ? new Date(att.started_at).toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "short",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "-"}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                        <div className="text-right">
                          <span className="text-[10px] text-[var(--text-2)] block font-semibold">
                            Skor
                          </span>
                          <span className="font-mono text-base font-bold text-[var(--red-text)]">
                            {att.total_score}
                          </span>
                        </div>
                        <Link
                          href={`/teacher/attempts/${att.attempt_id}`}
                          className="btn-secondary px-3 min-h-[38px] text-xs inline-flex items-center gap-1"
                        >
                          <span>Review</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteSingleAttempt(att.attempt_id)}
                          className="min-w-[38px] min-h-[38px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--red-text)] hover:bg-[var(--red-tint)] rounded-[10px] transition cursor-pointer"
                          title="Hapus Sesi Attempt Ini"
                          aria-label="Hapus Sesi Attempt Ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--surface-border)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleDeleteStudent(activeStudent)}
                className="btn-secondary inline-flex items-center gap-1.5 px-4 text-xs text-[var(--red-text)] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Seluruh Data Siswa</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveStudent(null)}
                className="btn-primary px-5 text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
