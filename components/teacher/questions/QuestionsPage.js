// components/teacher/questions/QuestionsPage.js
"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  HelpCircle,
  Layers,
  CheckCircle,
  ListOrdered,
  Sparkles,
  X,
  Search,
  Filter,
  Eye,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

export default function TeacherQuestionsPage() {
  const [questions, setQuestions] = useState([]);
  const [aspectFilter, setAspectFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [aspect, setAspect] = useState("decomposition");
  const [type, setType] = useState("mcq");
  const [points] = useState("10");

  // MCQ Options
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [optE, setOptE] = useState("");
  const [correctKey, setCorrectKey] = useState("A");

  // Short Answer
  const [acceptedWords, setAcceptedWords] = useState("");
  const [images, setImages] = useState([]);

  // Ordering
  const [orderSteps, setOrderSteps] = useState([
    "Tahap langkah awal 1",
    "Tahap langkah berikutnya 2",
    "Tahap langkah berikutnya 3",
    "Tahap langkah penyelesaian 4",
  ]);

  const [submitting, setSubmitting] = useState(false);

  const fetchQuestions = async () => {
    try {
      const res = await fetch(`/api/teacher/questions?aspect=${aspectFilter}`);
      if (res.ok) {
        const d = await res.json();
        setQuestions(d.questions || []);
      }
    } catch (err) {
      console.error("Error fetching questions:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [aspectFilter]);

  const handleAddOrderStep = () => {
    if (orderSteps.length < 8) {
      setOrderSteps([...orderSteps, ""]);
    }
  };

  const handleRemoveOrderStep = (index) => {
    if (orderSteps.length > 2) {
      setOrderSteps(orderSteps.filter((_, idx) => idx !== index));
    }
  };

  const handleUpdateOrderStep = (index, val) => {
    const updated = [...orderSteps];
    updated[index] = val;
    setOrderSteps(updated);
  };

  const handleMoveOrderStep = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= orderSteps.length) return;
    const updated = [...orderSteps];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);
    setOrderSteps(updated);
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      let options = null;
      let answer_key = {};

      if (type === "mcq") {
        const rawOptions = [
          { key: "A", text: optA.trim() },
          { key: "B", text: optB.trim() },
          { key: "C", text: optC.trim() },
          { key: "D", text: optD.trim() },
          { key: "E", text: optE.trim() },
        ];
        if (rawOptions.some((opt) => opt.text === "")) {
          alert("Semua opsi pilihan ganda (A, B, C, D, dan E) wajib diisi.");
          setSubmitting(false);
          return;
        }
        if (!["A", "B", "C", "D", "E"].includes(correctKey)) {
          alert("Kunci jawaban benar harus dipilih dari A sampai E.");
          setSubmitting(false);
          return;
        }
        options = rawOptions;
        answer_key = { correct: correctKey };
      } else if (type === "short_answer") {
        options = null;
        answer_key = {
          accepted: acceptedWords
            .split(",")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean),
        };
      } else if (type === "ordering") {
        const validSteps = orderSteps.filter((s) => s.trim() !== "");
        if (validSteps.length < 2) {
          alert("Minimal isi 2 langkah tahapan yang valid untuk tipe mengurutkan.");
          setSubmitting(false);
          return;
        }

        options = validSteps.map((stepText, idx) => ({
          key: String(idx + 1),
          text: stepText.trim(),
        }));

        answer_key = {
          order: validSteps.map((_, idx) => String(idx + 1)),
        };
      }

      const payload = {
        title,
        body,
        aspect,
        type,
        points: Number(points),
        options,
        answer_key,
        images: images.map((img) => img.dataUrl),
      };

      const res = await fetch("/api/teacher/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setShowModal(false);
        setTitle("");
        setBody("");
        setOptA("");
        setOptB("");
        setOptC("");
        setOptD("");
        setOptE("");
        setCorrectKey("A");
        setAcceptedWords("");
        setOrderSteps([
          "Tahap langkah awal 1",
          "Tahap langkah berikutnya 2",
          "Tahap langkah berikutnya 3",
          "Tahap langkah penyelesaian 4",
        ]);
        setAspect("decomposition");
        setType("mcq");
        setPoints(10);
        setImages([]);
        fetchQuestions();
      } else {
        const errData = await res.json();
        alert(errData.error || "Gagal menyimpan soal");
      }
    } catch (err) {
      alert("Terjadi kesalahan jaringan.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    const maxBytes = 5 * 1024 * 1024;

    if (images.length + files.length > 3) {
      alert("Maksimal 3 gambar per soal.");
      return;
    }

    files.forEach((file) => {
      if (!allowedTypes.includes(file.type)) {
        alert(`Format ${file.name} tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP.`);
        return;
      }
      if (file.size > maxBytes) {
        alert(`Ukuran ${file.name} melebihi batas 5MB.`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setImages((prev) =>
          prev.length < 3 ? [...prev, { name: file.name, dataUrl: reader.result }] : prev
        );
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveImage = (idx) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleReplaceImage = (idx, e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      alert("Format tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("Ukuran gambar melebihi batas 5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImages((prev) =>
        prev.map((item, i) => (i === idx ? { name: file.name, dataUrl: reader.result } : item))
      );
    };
    reader.readAsDataURL(file);
  };

  const handleDelete = async (id, e) => {
    if (e) e.stopPropagation();
    if (!confirm("Hapus butir soal ini?")) return;
    const res = await fetch(`/api/teacher/questions?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      if (selectedQuestion?.id === id) {
        setSelectedQuestion(null);
      }
      fetchQuestions();
    } else {
      alert("Gagal menghapus soal.");
    }
  };

  const filteredQuestions = questions.filter((q) => {
    const matchType = typeFilter === "all" || q.type === typeFilter;
    const matchSearch =
      q.title?.toLowerCase().includes(search.toLowerCase()) ||
      q.body?.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  const aspectLabels = {
    decomposition: "Dekomposisi",
    pattern_recognition: "Pengenalan Pola",
    abstraction: "Abstraksi",
    algorithmic: "Berpikir Algoritmik",
  };

  return (
    <div className="flex-1 flex flex-col w-full min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text)] flex items-center gap-2.5">
              <Layers className="w-7 h-7 text-[var(--red)]" />
              <span>Bank Soal Computational Thinking</span>
            </h1>
            <p className="text-sm text-[var(--text-2)] mt-0.5">
              Repositori butir soal Pilihan Ganda, Mengurutkan Langkah, dan Isian Singkat
            </p>
          </div>

          <button
            type="button"
            suppressHydrationWarning
            onClick={() => {
              setTitle("");
              setBody("");
              setOptA("");
              setOptB("");
              setOptC("");
              setOptD("");
              setOptE("");
              setCorrectKey("A");
              setAcceptedWords("");
              setOrderSteps([
                "Tahap langkah awal 1",
                "Tahap langkah berikutnya 2",
                "Tahap langkah berikutnya 3",
                "Tahap langkah penyelesaian 4",
              ]);
              setAspect("decomposition");
              setType("mcq");
              setPoints(10);
              setImages([]);
              setShowModal(true);
            }}
            className="btn-primary inline-flex items-center justify-center gap-2 px-4 text-xs sm:text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Butir Soal Baru</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="glass p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[var(--text-2)] mr-1 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Aspek:
            </span>
            {[
              { id: "all", label: "Semua Aspek" },
              { id: "decomposition", label: "Dekomposisi" },
              { id: "pattern_recognition", label: "Pengenalan Pola" },
              { id: "abstraction", label: "Abstraksi" },
              { id: "algorithmic", label: "Algoritmik" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                suppressHydrationWarning
                onClick={() => setAspectFilter(tab.id)}
                className={`px-3 min-h-[38px] rounded-[10px] text-xs font-bold transition cursor-pointer ${
                  aspectFilter === tab.id
                    ? "bg-[var(--red)] text-[var(--btn-primary-text)]"
                    : "bg-[var(--surface-solid)] text-[var(--text-2)] hover:text-[var(--text)] border border-[var(--surface-border)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="input-warm px-3 py-1.5 text-xs font-semibold"
              aria-label="Filter Tipe Soal"
              suppressHydrationWarning
            >
              <option value="all">Semua Tipe Soal</option>
              <option value="mcq">Pilihan Ganda (MCQ)</option>
              <option value="ordering">Mengurutkan Langkah (Ordering)</option>
              <option value="short_answer">Isian Singkat</option>
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-2)] absolute left-3 top-3.5" />
              <input
                type="text"
                placeholder="Cari narasi soal..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input-warm pl-8 pr-3 py-1.5 text-xs font-medium w-48"
                suppressHydrationWarning
              />
            </div>
          </div>
        </div>

        {/* Daftar Kartu Soal */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true" aria-label="Memuat bank soal">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="surface-solid p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="skeleton h-5 w-24 rounded-full" />
                  <div className="skeleton h-5 w-20 rounded-full" />
                </div>
                <div className="skeleton h-5 w-3/4" />
                <div className="space-y-2">
                  <div className="skeleton h-3.5 w-full" />
                  <div className="skeleton h-3.5 w-11/12" />
                  <div className="skeleton h-3.5 w-2/3" />
                </div>
                <div className="pt-3 border-t border-[var(--surface-border)] flex justify-between items-center">
                  <div className="skeleton h-4 w-24" />
                  <div className="skeleton h-8 w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="surface-solid p-12 text-center space-y-2">
            <HelpCircle className="w-10 h-10 text-[var(--text-2)] mx-auto" />
            <p className="font-display text-base font-bold text-[var(--text)]">
              Belum ada butir soal pada kategori ini.
            </p>
            <p className="text-xs text-[var(--text-2)]">
              Klik tombol &ldquo;Buat Butir Soal Baru&rdquo; untuk mulai menambahkan instrumen.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredQuestions.map((q) => (
              <div
                key={q.id}
                onClick={() => setSelectedQuestion(q)}
                className="surface-solid card-hover p-5 flex flex-col justify-between cursor-pointer group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3 gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--red-tint)] border border-[var(--glass-accent-border)] text-[var(--red-text)] text-[10px] font-bold uppercase tracking-wider">
                      {aspectLabels[q.aspect] || q.aspect?.replace("_", " ")}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {Array.isArray(q.cached_hints) && q.cached_hints.length === 5 && (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
                          style={{ backgroundColor: "var(--gold)", color: "#2B1A1C" }}
                        >
                          <Sparkles className="w-3 h-3" /> Hint Siap
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => handleDelete(q.id, e)}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--red-text)] hover:bg-[var(--red-tint)] rounded-[10px] transition cursor-pointer"
                        title="Hapus Soal"
                        aria-label="Hapus Soal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <h2 className="font-display text-base font-bold text-[var(--text)] mb-1.5 line-clamp-1 group-hover:text-[var(--red-text)] transition">
                    {q.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--text-2)] line-clamp-3 leading-[1.6] mb-4">
                    {q.body}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--surface-border)] flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-bold text-[var(--text)]">
                    {q.type === "ordering" ? (
                      <span className="flex items-center gap-1 text-[var(--warning)]">
                        <ListOrdered className="w-3.5 h-3.5" /> Mengurutkan
                      </span>
                    ) : q.type === "mcq" ? (
                      <span className="text-[var(--red-text)]">Pilihan Ganda</span>
                    ) : (
                      <span className="text-[var(--success)]">Isian Singkat</span>
                    )}
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[var(--text-2)] font-bold bg-[var(--surface-subtle)] px-2.5 py-1 rounded-full">
                      {q.points || 10} Poin
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedQuestion(q);
                      }}
                      className="btn-secondary inline-flex items-center gap-1 px-3 min-h-[36px] text-xs font-bold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Detail
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal Buat Soal Baru */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="fixed inset-0 bg-black/55 backdrop-blur-md" onClick={() => setShowModal(false)} />
            <div className="glass relative z-10 max-w-xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-4 modal-enter">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--surface-border)]">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-[10px] bg-[var(--red-tint)] text-[var(--red-text)] flex items-center justify-center">
                    <Plus className="w-4 h-4" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-[var(--text)]">
                    Buat Butir Soal Baru
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  aria-label="Tutup Form"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] rounded-[10px] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveQuestion} className="space-y-4 text-xs sm:text-sm">
                <div>
                  <label htmlFor="qTitle" className="block font-bold text-[var(--text)] mb-1">
                    Judul Ringkas Soal <span className="text-[var(--red-text)]">*</span>
                  </label>
                  <input
                    id="qTitle"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Mengurutkan Tahapan Algoritma Sort"
                    className="input-warm w-full px-3.5 py-2.5 text-sm font-semibold"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="qAspect" className="block font-bold text-[var(--text)] mb-1">
                      Aspek CT
                    </label>
                    <select
                      id="qAspect"
                      value={aspect}
                      onChange={(e) => setAspect(e.target.value)}
                      className="input-warm w-full px-3 py-2 text-xs font-medium"
                    >
                      <option value="decomposition">Dekomposisi</option>
                      <option value="pattern_recognition">Pengenalan Pola</option>
                      <option value="abstraction">Abstraksi</option>
                      <option value="algorithmic">Berpikir Algoritmik</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="qType" className="block font-bold text-[var(--text)] mb-1">
                      Tipe Soal
                    </label>
                    <select
                      id="qType"
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                      className="input-warm w-full px-3 py-2 text-xs font-bold"
                    >
                      <option value="mcq">Pilihan Ganda (MCQ)</option>
                      <option value="ordering">Mengurutkan Langkah (Ordering)</option>
                      <option value="short_answer">Isian Singkat (Short Answer)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="qBody" className="block font-bold text-[var(--text)] mb-1">
                    Narasi / Teks Soal &amp; Instruksi <span className="text-[var(--red-text)]">*</span>
                  </label>
                  <textarea
                    id="qBody"
                    rows={4}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder={
                      type === "ordering"
                        ? "Tuliskan narasi studi kasus dan instruksi siswa..."
                        : "Tuliskan permasalahan studi kasus yang menguji logika CT siswa..."
                    }
                    className="input-warm w-full px-3.5 py-2.5 text-xs sm:text-sm font-medium"
                    required
                  />
                </div>

                <div className="space-y-2 border-t border-[var(--surface-border)] pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--text)]">
                      Gambar Pendukung ({images.length}/3):
                    </span>
                    {images.length < 3 && (
                      <label className="btn-secondary px-3 py-1.5 text-xs font-bold cursor-pointer">
                        + Upload Gambar
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                          multiple
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--text-2)]">
                    Format JPG, JPEG, PNG, WEBP • Maks. 5MB per gambar • Maks. 3 gambar/soal
                  </p>
                  {images.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                      {images.map((img, idx) => (
                        <div
                          key={idx}
                          className="surface-subtle p-2 rounded-[10px] space-y-2 flex flex-col justify-between"
                        >
                          <img
                            src={img.dataUrl}
                            alt={img.name || `Preview ${idx + 1}`}
                            className="w-full h-24 object-contain rounded-[8px] bg-[var(--surface-solid)]"
                          />
                          <div className="flex items-center gap-1.5">
                            <label className="btn-secondary flex-1 text-center py-1 text-[10px] font-bold cursor-pointer">
                              Ganti
                              <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                onChange={(e) => handleReplaceImage(idx, e)}
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(idx)}
                              className="px-2 py-1 rounded-[8px] text-[10px] font-bold bg-[var(--red-tint)] text-[var(--red-text)] cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {type === "mcq" && (
                  <div className="space-y-2 border-t border-[var(--surface-border)] pt-3">
                    <p className="font-bold text-[var(--text)]">Opsi Pilihan Ganda &amp; Kunci Benar:</p>
                    <input type="text" placeholder="Pilihan A" value={optA} onChange={(e) => setOptA(e.target.value)} className="input-warm w-full px-3 py-2 text-xs" required />
                    <input type="text" placeholder="Pilihan B" value={optB} onChange={(e) => setOptB(e.target.value)} className="input-warm w-full px-3 py-2 text-xs" required />
                    <input type="text" placeholder="Pilihan C" value={optC} onChange={(e) => setOptC(e.target.value)} className="input-warm w-full px-3 py-2 text-xs" required />
                    <input type="text" placeholder="Pilihan D" value={optD} onChange={(e) => setOptD(e.target.value)} className="input-warm w-full px-3 py-2 text-xs" required />
                    <input type="text" placeholder="Pilihan E" value={optE} onChange={(e) => setOptE(e.target.value)} className="input-warm w-full px-3 py-2 text-xs" required />
                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      <span className="font-bold text-[var(--text)]">Kunci Benar:</span>
                      {["A", "B", "C", "D", "E"].map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setCorrectKey(k)}
                          className={`min-w-[44px] min-h-[44px] rounded-[10px] font-mono font-bold transition cursor-pointer ${
                            correctKey === k
                              ? "bg-[var(--red)] text-[var(--btn-primary-text)]"
                              : "bg-[var(--surface-solid)] text-[var(--text)] border border-[var(--surface-border)]"
                          }`}
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {type === "ordering" && (
                  <div className="space-y-3 border-t border-[var(--surface-border)] pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-[var(--text)]">
                          Susun Tahapan Sesuai Urutan yang BENAR
                        </p>
                        <p className="text-xs text-[var(--text-2)]">
                          Saat siswa mengerjakan, urutan ini otomatis diacak sistem.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddOrderStep}
                        disabled={orderSteps.length >= 8}
                        className="btn-secondary px-3 text-xs cursor-pointer disabled:opacity-40"
                      >
                        + Tambah
                      </button>
                    </div>

                    <div className="space-y-2">
                      {orderSteps.map((stepText, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-[10px] bg-[var(--red)] text-[var(--btn-primary-text)] font-mono font-bold flex items-center justify-center text-xs shrink-0">
                            {idx + 1}
                          </span>
                          <input
                            type="text"
                            value={stepText}
                            onChange={(e) => handleUpdateOrderStep(idx, e.target.value)}
                            placeholder={`Tulis langkah ${idx + 1}...`}
                            className="input-warm flex-1 px-3 py-2 text-xs font-medium"
                            required
                          />
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMoveOrderStep(idx, idx - 1)}
                              disabled={idx === 0}
                              aria-label="Naikkan langkah"
                              className="btn-secondary min-w-[36px] min-h-[36px] flex items-center justify-center disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveOrderStep(idx, idx + 1)}
                              disabled={idx === orderSteps.length - 1}
                              aria-label="Turunkan langkah"
                              className="btn-secondary min-w-[36px] min-h-[36px] flex items-center justify-center disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveOrderStep(idx)}
                              disabled={orderSteps.length <= 2}
                              aria-label="Hapus baris"
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--red-text)] rounded-[10px] disabled:opacity-25 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {type === "short_answer" && (
                  <div className="border-t border-[var(--surface-border)] pt-3">
                    <label htmlFor="qAccepted" className="block font-bold text-[var(--text)] mb-1">
                      Kata Kunci Jawaban Benar (Pisahkan koma untuk variasi sinonim)
                    </label>
                    <input
                      id="qAccepted"
                      type="text"
                      placeholder="cpu, processor, prosesor"
                      value={acceptedWords}
                      onChange={(e) => setAcceptedWords(e.target.value)}
                      className="input-warm w-full px-3.5 py-2 text-xs font-mono"
                      required
                    />
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--surface-border)]">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="btn-secondary px-4 text-xs sm:text-sm cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary px-5 text-xs sm:text-sm cursor-pointer disabled:opacity-55"
                  >
                    {submitting ? "Menyimpan Soal..." : "Simpan Butir Soal"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Detail Butir Soal (Read-Only + Hapus) */}
        {selectedQuestion && (() => {
          const stageLabels = {
            pemantik: "Pemantik",
            konsep: "Konsep",
            struktur: "Struktur",
            contoh: "Contoh",
            solusi_lengkap: "Solusi Lengkap",
            penjelasan: "Solusi Lengkap",
          };

          const q = selectedQuestion;
          const correctMcqKey = String(q.answer_key?.correct || "").toUpperCase();
          const acceptedList = Array.isArray(q.answer_key?.accepted)
            ? q.answer_key.accepted
            : q.answer_key?.correct
            ? [q.answer_key.correct]
            : [];

          const orderedSteps = (() => {
            if (!Array.isArray(q.options)) return [];
            if (Array.isArray(q.answer_key?.order) && q.answer_key.order.length > 0) {
              return q.answer_key.order
                .map((k) => q.options.find((opt) => String(opt.key) === String(k)))
                .filter(Boolean);
            }
            return q.options;
          })();

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
              <div className="fixed inset-0 bg-black/55 backdrop-blur-md" onClick={() => setSelectedQuestion(null)} />
              <div className="glass relative z-10 max-w-2xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-5 modal-enter">
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--surface-border)]">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--red-tint)] border border-[var(--glass-accent-border)] text-[var(--red-text)] text-[10px] font-bold uppercase tracking-wider">
                        {aspectLabels[q.aspect] || q.aspect}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface-solid)] border border-[var(--surface-border)] text-[var(--text)] text-[10px] font-bold">
                        {q.type === "ordering"
                          ? "Mengurutkan Langkah (Ordering)"
                          : q.type === "mcq"
                          ? "Pilihan Ganda (MCQ)"
                          : "Isian Singkat (Short Answer)"}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold" style={{ backgroundColor: "var(--gold)", color: "#2B1A1C" }}>
                        {q.points || 10} Poin
                      </span>
                    </div>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text)] leading-snug">
                      {q.title}
                    </h2>
                    <p className="text-[11px] font-mono text-[var(--text-2)]">ID: {q.id}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedQuestion(null)}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] rounded-[10px] cursor-pointer shrink-0"
                    aria-label="Tutup Detail Soal"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-[var(--text-2)] uppercase tracking-wider">
                    Narasi / Teks Soal &amp; Instruksi
                  </p>
                  <div className="surface-solid p-4 text-sm sm:text-base text-[var(--text)] leading-[1.65] whitespace-pre-line">
                    {q.body}
                  </div>
                  {Array.isArray(q.images) && q.images.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {q.images.map((src, idx) => (
                        <div
                          key={idx}
                          className="surface-subtle p-2 rounded-[12px] flex items-center justify-center overflow-hidden"
                        >
                          <img
                            src={src}
                            alt={`Gambar soal ${idx + 1}`}
                            className="w-full max-h-60 object-contain rounded-[8px]"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-[var(--text-2)] uppercase tracking-wider">
                    Konfigurasi Jawaban &amp; Kunci Benar
                  </p>

                  {q.type === "mcq" && (
                    <div className="space-y-2">
                      {(q.options || []).map((opt) => {
                        const isKey = String(opt.key).toUpperCase() === correctMcqKey;
                        return (
                          <div
                            key={opt.key}
                            className="flex items-center justify-between gap-3 p-3 rounded-[10px] border text-xs sm:text-sm"
                            style={
                              isKey
                                ? {
                                    backgroundColor: "var(--success-bg)",
                                    borderColor: "var(--success-border)",
                                    color: "var(--text)",
                                  }
                                : {
                                    backgroundColor: "var(--surface-solid)",
                                    borderColor: "var(--surface-border)",
                                    color: "var(--text-2)",
                                  }
                            }
                          >
                            <div>
                              <span className="font-mono font-bold mr-2 text-[var(--text)]">
                                {opt.key}.
                              </span>
                              <span>{opt.text}</span>
                            </div>
                            {isKey && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0" style={{ backgroundColor: "var(--success)", color: "#140A0C" }}>
                                <CheckCircle className="w-3 h-3" /> Kunci Benar
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {q.type === "ordering" && (
                    <div className="space-y-2">
                      {orderedSteps.map((step, idx) => (
                        <div
                          key={step.key}
                          className="surface-solid flex items-center gap-3 p-3 text-xs sm:text-sm text-[var(--text)]"
                        >
                          <span className="w-6 h-6 rounded-[10px] bg-[var(--red)] text-[var(--btn-primary-text)] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-medium">{step.text}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {(q.type === "short_answer" || q.type === "short") && (
                    <div
                      className="p-4 rounded-[14px] border space-y-2"
                      style={{
                        backgroundColor: "var(--success-bg)",
                        borderColor: "var(--success-border)",
                      }}
                    >
                      <p className="text-xs font-bold text-[var(--success)]">
                        Kata Kunci Jawaban Diterima (Tidak Peka Huruf Besar/Kecil):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {acceptedList.length > 0 ? (
                          acceptedList.map((word, idx) => (
                            <span
                              key={idx}
                              className="px-3 py-1 rounded-[10px] bg-[var(--surface-solid)] border border-[var(--success-border)] text-[var(--text)] font-mono font-bold text-xs"
                            >
                              {word}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-[var(--text-2)] italic">
                            Tidak ada kata kunci terdaftar.
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[var(--text-2)] uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[var(--gold)]" />
                      <span>5-Step AI Scaffolding Tersimpan</span>
                    </p>
                    {Array.isArray(q.cached_hints) && q.cached_hints.length > 0 && (
                      <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-[var(--red-tint)] text-[var(--red-text)]">
                        {q.cached_hints[0]?.source === "ai" ? "Gemini AI" : "Offline Rule"}
                      </span>
                    )}
                  </div>

                  {Array.isArray(q.cached_hints) && q.cached_hints.length > 0 ? (
                    <div className="space-y-2">
                      {q.cached_hints.map((h) => (
                        <div key={h.step} className="surface-solid p-3 text-xs space-y-0.5">
                          <p className="font-bold text-[var(--red-text)]">
                            Tahap {h.step}: {stageLabels[h.name] || h.name}
                          </p>
                          <p className="text-[var(--text)] leading-[1.6]">{h.content}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="surface-solid p-3.5 text-xs text-[var(--text-2)] italic">
                      Petunjuk AI belum di-cache dan akan dibuat otomatis saat siswa membuka bantuan pada soal ini.
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-[var(--surface-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-xs text-[var(--text-2)] font-mono">
                    {q.created_at
                      ? `Dibuat: ${new Date(q.created_at).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`
                      : "Butir soal bawaan bank soal"}
                  </span>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={(e) => handleDelete(q.id, e)}
                      className="btn-secondary inline-flex items-center gap-1.5 px-4 text-xs text-[var(--red-text)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Soal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedQuestion(null)}
                      className="btn-primary px-4 text-xs cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </main>
    </div>
  );
}
