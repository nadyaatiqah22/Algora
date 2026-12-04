// components/teacher/login/LoginPage.js
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import logoImg from "@/app/logo1.png";
import { Lock, User, ArrowRight, Home, AlertCircle, Eye, EyeOff } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function TeacherLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/teacher", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal login");

      const params = new URLSearchParams(window.location.search);
      const redirectTo = params.get("redirect");
      const safeTarget =
        redirectTo && redirectTo.startsWith("/teacher") && redirectTo !== "/teacher/login"
          ? redirectTo
          : "/teacher/dashboard";

      router.push(safeTarget);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-4 sm:px-6 py-6">
      <header className="max-w-5xl mx-auto w-full flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 min-h-[44px]">
          <img
            src={logoImg.src}
            alt="Logo ALGORA"
            className="w-9 h-9 rounded-[10px] object-cover shrink-0"
          />
          <span className="font-display font-bold text-lg text-[var(--text)]">
            ALGORA Guru
          </span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="sm:mx-auto sm:w-full sm:max-w-md py-8 space-y-6">
        <div className="text-left space-y-1.5">
          <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text)]">
            Masuk Portal Pendidik
          </h1>
          <p className="text-sm text-[var(--text-2)]">
            Masukkan username dan kata sandi akun guru untuk mengelola bank soal, room latihan, dan analitik siswa.
          </p>
        </div>

        <div className="surface-solid card-active-edge p-6 sm:p-8">
          {error && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-[10px] bg-[var(--red-tint)] border border-[var(--glass-accent-border)] text-[var(--red-text)] text-xs sm:text-sm font-semibold flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="teacherUsername" className="block text-sm font-bold text-[var(--text)] mb-1.5">
                Username Guru
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-2)]">
                  <User className="w-4 h-4" />
                </div>
                <input
                  id="teacherUsername"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input-warm w-full pl-10 pr-3.5 py-2.5 text-sm font-medium"
                  placeholder="Masukkan username guru"
                  required
                  suppressHydrationWarning
                />
              </div>
            </div>

            <div>
              <label htmlFor="teacherPassword" className="block text-sm font-bold text-[var(--text)] mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-2)]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="teacherPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-warm w-full pl-10 pr-12 py-2.5 text-sm font-medium"
                  placeholder="Masukkan kata sandi"
                  required
                  suppressHydrationWarning
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                  title={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                  suppressHydrationWarning
                  className="absolute inset-y-0 right-0 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--red-text)] rounded-r-[10px] transition cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              suppressHydrationWarning
              className="btn-primary w-full px-4 text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
            >
              <span>{loading ? "Memverifikasi..." : "Masuk ke Panel Guru"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[var(--surface-border)] text-center">
            <Link
              href="/"
              className="text-xs sm:text-sm font-bold text-[var(--text-2)] hover:text-[var(--red-text)] inline-flex items-center gap-1.5 min-h-[44px]"
            >
              <Home className="w-4 h-4" />
              <span>Kembali ke Halaman Utama Siswa</span>
            </Link>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-[var(--text-2)] py-2">
        Developed by <strong className="text-[var(--text)] font-bold">Nadya Atiqah Adha</strong> | Pendidikan Teknologi Informasi, Universitas Negeri Surabaya
      </footer>
    </div>
  );
}
