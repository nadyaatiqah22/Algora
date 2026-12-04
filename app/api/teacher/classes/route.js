// app/api/teacher/classes/route.js
import { NextResponse } from "next/server";
import { dbService } from "@/lib/firebase-admin";

// GET: Ambil seluruh daftar kelas beserta statistik jumlah siswa dan room terkait
export async function GET() {
  try {
    const classes = await dbService.getCollection("classes");
    const students = await dbService.getCollection("students");
    const attempts = await dbService.getCollection("attempts");

    const enriched = classes.map(c => {
      const classStudents = students.filter(s => s.class_id === c.id || s.class_name?.toLowerCase() === c.name?.toLowerCase());
      const classAttempts = attempts.filter(a => a.class_name?.toLowerCase() === c.name?.toLowerCase());

      return {
        ...c,
        student_count: classStudents.length,
        attempt_count: classAttempts.length,
      };
    });

    return NextResponse.json({ classes: enriched });
  } catch (err) {
    console.error("GET classes error:", err);
    return NextResponse.json({ error: "Gagal memuat data kelas" }, { status: 500 });
  }
}

// POST: Tambah kelas baru (Create)
export async function POST(req) {
  try {
    const { name, description = "" } = await req.json();
    const cleanName = name?.trim()?.toUpperCase();

    if (!cleanName) {
      return NextResponse.json({ error: "Nama kelas wajib diisi." }, { status: 400 });
    }

    const existingClasses = await dbService.getCollection("classes");
    const duplicate = existingClasses.find(c => c.name?.toUpperCase() === cleanName);
    if (duplicate) {
      return NextResponse.json({ error: `Kelas dengan nama "${cleanName}" sudah terdaftar.` }, { status: 400 });
    }

    const id = `class_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newClass = {
      id,
      name: cleanName,
      description: description.trim(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await dbService.setDoc("classes", id, newClass);
    return NextResponse.json({ success: true, class: newClass });
  } catch (err) {
    console.error("POST classes error:", err);
    return NextResponse.json({ error: "Gagal menambah kelas baru." }, { status: 500 });
  }
}

// PUT: Perbarui nama atau informasi kelas (Update)
export async function PUT(req) {
  try {
    const { id, name, description = "" } = await req.json();
    const cleanName = name?.trim()?.toUpperCase();

    if (!id || !cleanName) {
      return NextResponse.json({ error: "ID dan Nama kelas wajib diisi." }, { status: 400 });
    }

    const existingClass = await dbService.getDoc("classes", id);
    if (!existingClass) {
      return NextResponse.json({ error: "Kelas tidak ditemukan." }, { status: 404 });
    }

    // Cek duplikasi nama dengan kelas lain
    const existingClasses = await dbService.getCollection("classes");
    const duplicate = existingClasses.find(c => c.id !== id && c.name?.toUpperCase() === cleanName);
    if (duplicate) {
      return NextResponse.json({ error: `Nama kelas "${cleanName}" sudah digunakan oleh kelas lain.` }, { status: 400 });
    }

    const oldName = existingClass.name;

    // Perbarui data kelas
    await dbService.updateDoc("classes", id, {
      name: cleanName,
      description: description.trim(),
      updated_at: new Date().toISOString(),
    });

    // Jika nama kelas berubah, sinkronkan nama kelas pada data siswa yang terdaftar
    if (oldName !== cleanName) {
      const students = await dbService.getCollection("students");
      for (const std of students) {
        if (std.class_id === id || std.class_name?.toUpperCase() === oldName?.toUpperCase()) {
          await dbService.updateDoc("students", std.id, {
            class_name: cleanName,
            class_id: id,
          });
        }
      }
    }

    return NextResponse.json({ success: true, message: "Data kelas berhasil diperbarui." });
  } catch (err) {
    console.error("PUT classes error:", err);
    return NextResponse.json({ error: "Gagal memperbarui data kelas." }, { status: 500 });
  }
}

// DELETE: Hapus kelas (Delete)
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID kelas diperlukan." }, { status: 400 });
    }

    const existingClass = await dbService.getDoc("classes", id);
    if (!existingClass) {
      return NextResponse.json({ error: "Kelas tidak ditemukan." }, { status: 404 });
    }

    await dbService.deleteDoc("classes", id);
    return NextResponse.json({ success: true, message: "Kelas berhasil dihapus." });
  } catch (err) {
    console.error("DELETE classes error:", err);
    return NextResponse.json({ error: "Gagal menghapus data kelas." }, { status: 500 });
  }
}
