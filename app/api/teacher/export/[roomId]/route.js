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

    const escapeXml = (val) =>
      String(val ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");

    const columns = [
      { label: "No", width: 38 },
      { label: "Nama Siswa", width: 140 },
      { label: "Kelas", width: 75 },
      { label: "Nomor Absen", width: 80 },
      { label: "Status", width: 115 },
      { label: "Nilai Akhir", width: 70 },
      { label: "Perilaku Hint", width: 100 },
      { label: "Total Hint", width: 70 },
      { label: "Dekomposisi (%)", width: 95 },
      { label: "Pengenalan Pola (%)", width: 110 },
      { label: "Abstraksi (%)", width: 85 },
      { label: "Berpikir Algoritmik (%)", width: 120 },
      { label: "Waktu Mulai", width: 115 },
      { label: "Waktu Selesai", width: 115 },
      { label: "Durasi Pengerjaan (Menit)", width: 115 },
    ];

    const cell = (val, type = "String", styleId = "Data") =>
      `<Cell ss:StyleID="${styleId}"><Data ss:Type="${type}">${escapeXml(val)}</Data></Cell>`;

    const headerRow = `<Row ss:AutoFitHeight="1">${columns
      .map((c) => cell(c.label, "String", "Header"))
      .join("")}</Row>`;

    const dataRows = finishedAttempts
      .map((att, idx) => {
        const aspects = att.aspect_scores || {};
        return `<Row ss:AutoFitHeight="1">${[
          cell(idx + 1, "Number"),
          cell(att.student_name || "-"),
          cell(att.class_name || "-"),
          cell(att.student_absent || "-"),
          cell(statusLabel(att.status)),
          cell(Number(att.total_score ?? 0), "Number"),
          cell(att.hint_behavior || "Mandiri"),
          cell(Number(att.total_hints_used ?? 0), "Number"),
          cell(Number(aspects.decomposition?.percentage ?? 0), "Number"),
          cell(Number(aspects.pattern_recognition?.percentage ?? 0), "Number"),
          cell(Number(aspects.abstraction?.percentage ?? 0), "Number"),
          cell(Number(aspects.algorithmic?.percentage ?? 0), "Number"),
          cell(formatTime(att.started_at)),
          cell(formatTime(att.completed_at)),
          cell(getDurationMinutes(att), "Number"),
        ].join("")}</Row>`;
      })
      .join("");

    const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header">
   <Font ss:Bold="1"/>
   <Alignment ss:Vertical="Center" ss:WrapText="1"/>
   <Interior ss:Color="#F3E3E0" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="Data">
   <Alignment ss:Vertical="Center" ss:WrapText="1"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Rekap Nilai">
  <Table>
   ${columns.map((c) => `<Column ss:Width="${c.width}"/>`).join("\n   ")}
   ${headerRow}
   ${dataRows}
  </Table>
 </Worksheet>
</Workbook>`;

    const safeRoomTitle = String(room.title || room.code || "Room")
      .trim()
      .replace(/[\\/:*?"<>|]+/g, "_");

    return new NextResponse(xmlContent, {
      headers: {
        "Content-Type": "application/vnd.ms-excel; charset=utf-8",
        "Content-Disposition": `attachment; filename="RekapNilai_${safeRoomTitle}.xls"`,
      },
    });
  } catch (err) {
    console.error("Export CSV error:", err);
    return new NextResponse("Gagal menghasilkan CSV", { status: 500 });
  }
}
