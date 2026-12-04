// app/api/auth/teacher/route.js
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  safeEqualStrings,
} from "@/lib/auth";

// Rate limiter sederhana in-memory (maks 5 percobaan gagal per 5 menit per IP)
const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 5 * 60 * 1000;
const loginAttempts = new Map();

function getClientIp(req) {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "local";
}

function checkRateLimit(ip) {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record) return { blocked: false };
  if (now - record.firstAttemptAt > WINDOW_MS) {
    loginAttempts.delete(ip);
    return { blocked: false };
  }
  if (record.count >= MAX_FAILED_ATTEMPTS) {
    const remainingSec = Math.ceil((WINDOW_MS - (now - record.firstAttemptAt)) / 1000);
    return { blocked: true, remainingSec };
  }
  return { blocked: false };
}

function recordFailure(ip) {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record || now - record.firstAttemptAt > WINDOW_MS) {
    loginAttempts.set(ip, { count: 1, firstAttemptAt: now });
  } else {
    record.count += 1;
    loginAttempts.set(ip, record);
  }
}

export async function POST(req) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip);
    if (rate.blocked) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${rate.remainingSec} detik.`,
        },
        { status: 429 }
      );
    }

    const { username, password } = await req.json();

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      username.length === 0 ||
      password.length === 0
    ) {
      return NextResponse.json(
        { error: "Username dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const expectedUser = process.env.TEACHER_USERNAME;
    const expectedPass = process.env.TEACHER_PASSWORD;
    const authSecret = process.env.AUTH_SECRET;

    if (!expectedUser || !expectedPass || !authSecret) {
      return NextResponse.json(
        { error: "Konfigurasi autentikasi guru pada server belum lengkap." },
        { status: 500 }
      );
    }

    // Evaluasi keduanya secara konstan (peka huruf besar/kecil, harus persis sama)
    const [userMatch, passMatch] = await Promise.all([
      safeEqualStrings(username, expectedUser, authSecret),
      safeEqualStrings(password, expectedPass, authSecret),
    ]);

    if (!userMatch || !passMatch) {
      recordFailure(ip);
      return NextResponse.json(
        { error: "Username atau kata sandi tidak sesuai." },
        { status: 401 }
      );
    }

    loginAttempts.delete(ip);

    const token = await createSessionToken(expectedUser, authSecret);

    const response = NextResponse.json({
      success: true,
      user: {
        username: expectedUser,
        role: "teacher",
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: "Gagal memproses autentikasi." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true, message: "Berhasil logout" });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
  return response;
}
