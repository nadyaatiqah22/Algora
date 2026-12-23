// app/api/teacher/questions/route.js
import { NextResponse } from "next/server";
import { dbService } from "@/lib/firebase-admin";
import { generateHints } from "@/lib/gemini";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const aspect = searchParams.get("aspect");

  let questions = await dbService.getCollection("questions");
  if (aspect && aspect !== "all") {
    questions = questions.filter(q => q.aspect === aspect);
  }
  return NextResponse.json({ questions });
}

export async function POST(req) {
  try {
    const data = await req.json();
    if (!data.title?.trim() || !data.body?.trim()) {
      return NextResponse.json({ error: "Judul dan isi soal wajib diisi" }, { status: 400 });
    }

    const id = data.id || `q_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const question = {
      id,
      title: data.title.trim(),
      body: data.body.trim(),
      type: data.type || "mcq",
      aspect: data.aspect || "decomposition",
      points: Number(data.points) || 10,
      options: data.options || null,
      answer_key: data.answer_key || {},
      images: Array.isArray(data.images) ? data.images.slice(0, 3) : [],
      is_active: data.is_active !== false,
      created_at: new Date().toISOString(),
    };

    // Otomatis picu pembuatan petunjuk 5-Step AI saat soal baru disimpan
    try {
      const generatedHints = await generateHints(question);
      question.cached_hints = generatedHints;
    } catch (hintErr) {
      console.warn("Auto hint generation on save question:", hintErr);
    }

    await dbService.setDoc("questions", id, question);
    return NextResponse.json({ success: true, question });
  } catch (err) {
    console.error("Save question error:", err);
    return NextResponse.json({ error: "Gagal menyimpan soal" }, { status: 500 });
  }
}

export async function DELETE(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  await dbService.deleteDoc("questions", id);
  return NextResponse.json({ success: true });
}
