// components/teacher/rooms/RoomsPage.js
"use client";

import { useEffect, useState } from "react";
import { DoorOpen, Plus, Download, Trash2, Power } from "lucide-react";
import Link from "next/link";

export default function TeacherRoomsConfigPage() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRooms = async () => {
    try {
      const roomsRes = await fetch("/api/teacher/rooms");
      if (roomsRes.ok) {
        const roomsJson = await roomsRes.json();
        setRooms(roomsJson.rooms || []);
      }
    } catch (err) {
      console.error("Error fetching rooms data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const cycleRoomStatus = async (room) => {
    const current = room.status || "open";
    const nextStatus = current === "open" ? "closed" : "open";

    await fetch("/api/teacher/rooms", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: room.id, status: nextStatus }),
    });
    fetchRooms();
  };

  const handleDelete = async (id) => {
    if (!confirm("Hapus room asesmen ini?")) return;
    await fetch(`/api/teacher/rooms?id=${id}`, { method: "DELETE" });
    fetchRooms();
  };

  return (
    <div className="flex-1 flex flex-col w-full min-w-0">
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text)] flex items-center gap-2.5">
              <DoorOpen className="w-7 h-7 text-[var(--red)]" />
              <span>Konfigurasi Room Asesmen</span>
            </h1>
            <p className="text-sm text-[var(--text-2)] mt-0.5">
              Atur durasi, jumlah soal, mode adaptif berbasis pola &amp; aspek CT, dan status room
            </p>
          </div>

          <Link
            href="/teacher/rooms/create"
            className="btn-primary inline-flex items-center justify-center gap-2 px-4 text-xs sm:text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Room Latihan Baru</span>
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true" aria-label="Memuat daftar room">
            {[1, 2, 3].map((n) => (
              <div key={n} className="surface-solid p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="skeleton h-8 w-24" />
                  <div className="skeleton h-7 w-20 rounded-full" />
                </div>
                <div className="skeleton h-6 w-3/4" />
                <div className="space-y-2 pt-2">
                  <div className="skeleton h-3.5 w-full" />
                  <div className="skeleton h-3.5 w-5/6" />
                  <div className="skeleton h-3.5 w-4/6" />
                </div>
                <div className="pt-3 border-t border-[var(--surface-border)] flex justify-between items-center">
                  <div className="skeleton h-4 w-16" />
                  <div className="flex gap-2">
                    <div className="skeleton h-10 w-24" />
                    <div className="skeleton h-10 w-16" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <div className="surface-solid p-10 text-center space-y-2">
            <p className="font-display text-lg font-bold text-[var(--text)]">Belum ada room latihan.</p>
            <p className="text-sm text-[var(--text-2)]">
              Buat room baru untuk membagikan kode asesmen ke siswa.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {rooms.map((room) => {
              const isOpen = room.status === "open";
              const isDraft = room.status === "draft";
              return (
                <div
                  key={room.id}
                  className={`surface-solid card-hover p-6 flex flex-col justify-between space-y-4 ${
                    isOpen ? "card-active-edge" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3 gap-2">
                      <span className="font-mono font-bold text-base px-3 py-1 rounded-[10px] bg-[var(--red-tint)] border border-[var(--glass-accent-border)] text-[var(--red-text)]">
                        {room.code}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => cycleRoomStatus(room)}
                          className="px-2.5 min-h-[36px] rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer border"
                          style={
                            isOpen
                              ? {
                                  backgroundColor: "var(--success-bg)",
                                  color: "var(--success)",
                                  borderColor: "var(--success-border)",
                                }
                              : isDraft
                              ? {
                                  backgroundColor: "var(--warning-bg)",
                                  color: "var(--warning)",
                                  borderColor: "var(--warning-border)",
                                }
                              : {
                                  backgroundColor: "var(--surface-subtle)",
                                  color: "var(--text-2)",
                                  borderColor: "var(--surface-border)",
                                }
                          }
                        >
                          <Power className="w-3 h-3" />
                          <span>{isOpen ? "Open" : isDraft ? "Draft" : "Closed"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(room.id)}
                          aria-label="Hapus Room"
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-[10px] text-[var(--text-2)] hover:text-[var(--red-text)] hover:bg-[var(--red-tint)] transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <h2 className="font-display text-lg font-bold text-[var(--text)] leading-snug">
                      {room.title}
                    </h2>
                    <div className="mt-3 space-y-1.5 text-xs text-[var(--text-2)]">
                      <div className="flex items-center justify-between">
                        <span>Durasi Asesmen</span>
                        <span className="font-mono font-bold text-[var(--text)]">
                          {room.duration_minutes ? `${room.duration_minutes} Menit` : "Tanpa Batas"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Target Soal per Siswa</span>
                        <span className="font-mono font-bold text-[var(--text)]">
                          {room.question_count || 5} Butir
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Mode Adaptif</span>
                        <span className="font-bold text-[var(--red-text)]">
                          {room.adaptive_enabled !== false ? "Aktif (Pola & Aspek CT)" : "Acak Reguler"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Navigasi Kembali</span>
                        <span className="font-bold text-[var(--text)]">
                          {room.allow_back ? "Diizinkan" : "Hanya Maju"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>AI Scaffolding</span>
                        <span className="font-bold text-[var(--text)]">
                          {room.hints_enabled !== false
                            ? `Aktif (${room.max_hints_per_question || 5} Tahap)`
                            : "Mati"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[var(--surface-border)] flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-[var(--text-2)]">
                      {room.completed_count || 0} Selesai
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/teacher/rooms/${room.id}`}
                        className="btn-primary px-3.5 text-xs inline-flex items-center"
                      >
                        Pantau Live
                      </Link>
                      <a
                        href={`/api/teacher/export/${room.id}`}
                        download
                        className="btn-secondary px-3 text-xs inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" /> CSV
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
