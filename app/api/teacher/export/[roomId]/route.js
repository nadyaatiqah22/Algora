// app/teacher/export/[roomId]/route.js
import { NextResponse } from "next/server";
import { dbService } from "@/lib/firebase-admin";

export async function GET(req, { params }) {
  try {
    const { roomId } = await params;
    const room = await dbService.getDoc("rooms", roomId);
    if (!room) return new NextResponse("Room not found", { status: 404 });

    const allAttempts = await dbService.findWhere("attempts", "room_id", roomId);
    const completedAttempts = allAttempts.filter(a => a.status === "completed");

    // Header CSV UTF-8 dengan BOM
    const headers = [
      "No",
      "Nama Siswa",
      "Kelas",
      "No Absen",
      "Total Skor",
      "Perilaku Hint",
      "Dekomposisi (%)",
      "Pengenalan Pola (%)",
      "Abstraksi (%)",
      "Berpikir Algoritmik (%)",
      "Waktu Selesai"
    ];

    const rows = completedAttempts.map((att, idx) => {
      const aspects = att.aspect_scores || {};
      return [
        idx + 1,
        `"${att.student_name || ''}"`,
        `"${att.class_name || '-'}"`,
        `"${att.student_absent || '-'}"`,
        att.total_score || 0,
        `"${att.hint_behavior || 'Mandiri'}"`,
        aspects.decomposition?.percentage || 0,
        aspects.pattern_recognition?.percentage || 0,
        aspects.abstraction?.percentage || 0,
        aspects.algorithmic?.percentage || 0,
        `"${att.completed_at || '-'}"`
      ].join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");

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
