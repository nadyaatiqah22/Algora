// app/teacher/export/[roomId]/route.js
import { NextResponse } from "next/server";
import { dbService } from "@/lib/firebase-admin";

export async function GET(req, { params }) {
  try {
    const { roomId } = await params;
    const room = await dbService.getDoc("rooms", roomId);
    if (!room) return new NextResponse("Room not found", { status: 404 });

    const allAttempts = await dbService.findWhere("attempts", "room_id", roomId);
    const finishedAttempts = allAttempts
      .filter((a) => a.status !== "in_progress")
      .sort((a, b) => {
        const clsCmp = String(a.class_name || "").localeCompare(String(b.class_name || ""), "id");
        if (clsCmp !== 0) return clsCmp;
        return Number(a.student_absent || 0) - Number(b.student_absent || 0);
      });

    const escapeCsv = (val) => {
      const str = String(val ?? "").replace(/\r?\n/g, " ");
      return `"${str.replace(/"/g, '""')}"`;
    };

    const formatTime = (iso) => {
      if (!iso) return "-";
      return new Date(iso).toLocaleString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    };

    const getDurationMinutes = (att) => {
      if (!att.started_at || !att.completed_at) return 0;
      const diffMs = Math.max(
        0,
        new Date(att.completed_at).getTime() -
          new Date(att.started_at).getTime() -
          Number(att.total_paused_ms || 0)
      );
      return Math.round(diffMs / 60000);
    };

    const statusLabel = (status) => {
      if (status === "completed") return "Selesai";
      if (status === "expired") return "Waktu Habis";
      if (status === "closed_by_teacher") return "Room Ditutup Guru";
      return status || "-";
    };

    // Header CSV UTF-8 dengan BOM agar terbaca rapi di Microsoft Excel
    const headers = [
      "No",
      "Nama Siswa",
      "Kelas",
      "Nomor Absen",
      "Status",
      "Nilai Akhir",
      "Perilaku Hint",
      "Total Hint",
      "Dekomposisi (%)",
      "Pengenalan Pola (%)",
      "Abstraksi (%)",
      "Berpikir Algoritmik (%)",
      "Waktu Mulai",
      "Waktu Selesai",
      "Durasi Pengerjaan (Menit)",
    ];

    const rows = finishedAttempts.map((att, idx) => {
      const aspects = att.aspect_scores || {};
      return [
        idx + 1,
        escapeCsv(att.student_name || "-"),
        escapeCsv(att.class_name || "-"),
        escapeCsv(att.student_absent || "-"),
        escapeCsv(statusLabel(att.status)),
        Number(att.total_score ?? 0),
        escapeCsv(att.hint_behavior || "Mandiri"),
        Number(att.total_hints_used ?? 0),
        Number(aspects.decomposition?.percentage ?? 0),
        Number(aspects.pattern_recognition?.percentage ?? 0),
        Number(aspects.abstraction?.percentage ?? 0),
        Number(aspects.algorithmic?.percentage ?? 0),
        escapeCsv(formatTime(att.started_at)),
        escapeCsv(formatTime(att.completed_at)),
        getDurationMinutes(att),
      ].join(",");
    });

    const csvContent = "\uFEFFsep=,\r\n" + [headers.map(escapeCsv).join(","), ...rows].join("\r\n");

    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="rekap_nilai_${room.code || 'room'}.csv"`,
      },
    });
  } catch (err) {
    console.error("Export CSV error:", err);
    return new NextResponse("Gagal menghasilkan CSV", { status: 500 });
  }
}
