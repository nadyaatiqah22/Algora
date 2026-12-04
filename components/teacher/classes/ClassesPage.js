// components/teacher/classes/ClassesPage.js
"use client";

import { useEffect, useState } from "react";
import {
  GraduationCap,
  Plus,
  Pencil,
  Trash2,
  Users,
  Search,
  BookOpen,
  CheckCircle,
  X,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";

export default function TeacherClassesPage() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({ name: "", description: "" });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchClasses = async () => {
    try {
      const res = await fetch("/api/teacher/classes");
      if (res.ok) {
        const d = await res.json();
        setClasses(d.classes || []);
      }
    } catch (err) {
      console.error("Error fetching classes:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const openAddModal = () => {
    setEditId(null);
    setFormData({ name: "", description: "" });
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (c) => {
    setEditId(c.id);
    setFormData({ name: c.name || "", description: c.description || "" });
    setFormError("");
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || submitting) return;

    setSubmitting(true);
    setFormError("");

    try {
      const url = "/api/teacher/classes";
      const method = editId ? "PUT" : "POST";
      const payload = editId ? { id: editId, ...formData } : formData;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan kelas");
      }

      setModalOpen(false);
      setSuccessMsg(editId ? "Kelas berhasil diperbarui." : "Kelas baru berhasil ditambahkan.");
      setTimeout(() => setSuccessMsg(""), 3500);
      await fetchClasses();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : String(err?.message || err || "Gagal memproses formulir.");
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (c) => {
    const confirmText =
      (c.student_count || 0) > 0
        ? `Kelas "${c.name}" memiliki ${c.student_count} data siswa terdaftar. Yakin ingin menghapus kelas ini?`
        : `Hapus kelas "${c.name}"?`;

    if (!confirm(confirmText)) return;

    try {
      const res = await fetch(`/api/teacher/classes?id=${c.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus");

      setSuccessMsg(`Kelas ${c.name} berhasil dihapus.`);
      setTimeout(() => setSuccessMsg(""), 3500);
      fetchClasses();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err || "Terjadi kesalahan.");
      setFormError(msg);
    }
  };

  const filteredClasses = classes.filter(
    (c) =>
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.description?.toLowerCase().includes(search.toLowerCase())
  );

  const totalStudents = classes.reduce((sum, c) => sum + (c.student_count || 0), 0);

  return (
    <div className="flex-1 flex flex-col w-full min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text)] flex items-center gap-2.5">
              <GraduationCap className="w-7 h-7 text-[var(--red)]" />
              <span>Manajemen Kelas</span>
            </h1>
            <p className="text-sm text-[var(--text-2)] mt-0.5">
              Kelola rombongan belajar dan sinkronisasi pilihan kelas di beranda siswa
            </p>
          </div>

          <button
            type="button"
            suppressHydrationWarning
            onClick={openAddModal}
            className="btn-primary inline-flex items-center justify-center gap-2 px-4 text-xs sm:text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kelas Baru</span>
          </button>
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
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </span>
            <button
              type="button"
              onClick={() => setSuccessMsg("")}
              aria-label="Tutup Notifikasi"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* KPI Kelas (Asimetris 12 Kolom) */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-5 glass--accent card-active-edge p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-[10px] bg-[var(--red)] text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--red-text)] uppercase tracking-wider">
                Total Rombel
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[var(--text)]">
                {classes.length}
              </p>
            </div>
          </div>

          <div className="sm:col-span-4 glass p-5 flex items-center gap-4">
            <div
              className="w-12 h-12 rounded-[10px] flex items-center justify-center shrink-0"
              style={{ backgroundColor: "var(--success-bg)", color: "var(--success)" }}
            >
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--text-2)] uppercase tracking-wider">
                Siswa Terdaftar
              </p>
              <p className="font-mono text-2xl font-bold text-[var(--text)]">{totalStudents}</p>
            </div>
          </div>

          <div className="sm:col-span-3 glass p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-[10px] bg-[var(--red-tint)] text-[var(--red-text)] flex items-center justify-center shrink-0">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--text-2)] uppercase tracking-wider">
                Rata-Rata
              </p>
              <p className="font-mono text-2xl font-bold text-[var(--text)]">
                {classes.length > 0 ? Math.round(totalStudents / classes.length) : 0}
                <span className="text-xs font-normal text-[var(--text-2)]"> /kelas</span>
              </p>
            </div>
          </div>
        </div>

        {/* Tabel Data Kelas */}
        <div className="surface-solid overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[var(--surface-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[var(--text-2)] absolute left-3.5 top-3.5" />
              <input
                type="text"
                placeholder="Cari rombel/kelas..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input-warm w-full pl-9 pr-3.5 py-2 text-xs font-medium"
                suppressHydrationWarning
              />
            </div>
            <p className="text-xs font-mono font-semibold text-[var(--text-2)]">
              Menampilkan {filteredClasses.length} dari {classes.length} kelas
            </p>
          </div>

          {loading ? (
            <div className="p-5 space-y-3" aria-busy="true" aria-label="Memuat data kelas">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="surface-subtle p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="skeleton w-9 h-9" />
                    <div className="space-y-1.5">
                      <div className="skeleton h-4 w-28" />
                      <div className="skeleton h-3 w-20" />
                    </div>
                  </div>
                  <div className="skeleton h-4 w-40 hidden sm:block" />
                  <div className="skeleton h-7 w-20 rounded-full" />
                  <div className="flex gap-1.5">
                    <div className="skeleton w-9 h-9" />
                    <div className="skeleton w-9 h-9" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredClasses.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="font-display text-base font-bold text-[var(--text)]">
                Tidak ada data kelas yang sesuai.
              </p>
              <p className="text-xs text-[var(--text-2)]">
                Tambahkan kelas baru atau ubah kata kunci pencarian.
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
                    <th className="py-3.5 px-5">Nama Rombel / Kelas</th>
                    <th className="py-3.5 px-4">Keterangan / Jurusan</th>
                    <th className="py-3.5 px-4 text-center">Jumlah Siswa</th>
                    <th className="py-3.5 px-4 text-center">Riwayat Attempt</th>
                    <th className="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)] font-medium">
                  {filteredClasses.map((c) => (
                    <tr key={c.id} className="hover:bg-[var(--red-tint)]/35 transition">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-[10px] bg-[var(--red-tint)] text-[var(--red-text)] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                            {c.name?.slice(0, 2)}
                          </div>
                          <div>
                            <span className="font-bold text-[var(--text)] text-sm block">
                              {c.name}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--text-2)]">
                              ID: {c.id}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        {c.description ? (
                          <span className="text-[var(--text)]">{c.description}</span>
                        ) : (
                          <span className="italic text-[11px]">- Belum ada keterangan -</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <Link
                          href={`/teacher/students?classId=${c.name}`}
                          className="btn-secondary inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span className="font-mono">{c.student_count || 0} Siswa</span>
                        </Link>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span
                          className="inline-block px-2.5 py-1 rounded-full font-mono font-bold text-[11px]"
                          style={{
                            backgroundColor: "var(--warning-bg)",
                            color: "var(--warning)",
                          }}
                        >
                          {c.attempt_count || 0} Sesi
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/teacher/students?classId=${c.name}`}
                            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--red-text)] hover:bg-[var(--red-tint)] rounded-[10px] transition"
                            title="Detail Daftar Siswa"
                            aria-label="Detail Daftar Siswa"
                          >
                            <Users className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--warning)] hover:bg-[var(--warning-bg)] rounded-[10px] transition cursor-pointer"
                            title="Edit Data Kelas"
                            aria-label="Edit Data Kelas"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(c)}
                            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--red-text)] hover:bg-[var(--red-tint)] rounded-[10px] transition cursor-pointer"
                            title="Hapus Kelas"
                            aria-label="Hapus Kelas"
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/55 backdrop-blur-md" onClick={() => setModalOpen(false)} />

          <div className="glass relative w-full max-w-md p-6 z-10 modal-enter">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--surface-border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-[10px] bg-[var(--red-tint)] text-[var(--red-text)] flex items-center justify-center">
                  {editId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </div>
                <h3 className="font-display font-bold text-[var(--text)] text-base">
                  {editId ? "Edit Informasi Kelas" : "Tambah Kelas Baru"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup Modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] rounded-[10px] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 rounded-[10px] bg-[var(--red-tint)] border border-[var(--glass-accent-border)] text-[var(--red-text)] text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="classNameInput" className="block text-xs font-bold text-[var(--text)] mb-1">
                  Nama Kelas / Rombel <span className="text-[var(--red-text)]">*</span>
                </label>
                <input
                  id="classNameInput"
                  type="text"
                  placeholder="Misal: 11 TKJ 1"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value.toUpperCase() })
                  }
                  className="input-warm w-full px-3.5 py-2.5 text-sm font-mono font-bold uppercase"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label htmlFor="classDescInput" className="block text-xs font-bold text-[var(--text)] mb-1">
                  Keterangan / Deskripsi (Opsional)
                </label>
                <textarea
                  id="classDescInput"
                  rows={3}
                  placeholder="Misal: Teknik Komputer dan Jaringan - Lab 1"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-warm w-full px-3.5 py-2 text-xs resize-none font-medium"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary px-4 text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary px-5 text-xs cursor-pointer disabled:opacity-55"
                >
                  {submitting ? "Menyimpan..." : editId ? "Perbarui Kelas" : "Simpan Kelas"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
