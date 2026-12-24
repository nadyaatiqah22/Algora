// components/TeacherNav.js
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import logoImg from "@/app/logo1.png";
import {
  LayoutDashboard,
  DoorOpen,
  HelpCircle,
  GraduationCap,
  Users,
  Home,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function TeacherNav() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navs = [
    { label: "Dashboard Analitik", href: "/teacher/dashboard", icon: LayoutDashboard },
    { label: "Room Latihan", href: "/teacher/rooms", icon: DoorOpen },
    { label: "Bank Soal CT", href: "/teacher/questions", icon: HelpCircle },
    { label: "Kelola Kelas", href: "/teacher/classes", icon: GraduationCap },
    { label: "Data Siswa", href: "/teacher/students", icon: Users },
  ];

  const handleLogout = async () => {
    await fetch("/api/auth/teacher", { method: "DELETE" });
    window.location.href = "/teacher/login";
  };

  return (
    <>
      {/* Sidebar Kaca Desktop */}
      <aside className="hidden md:flex flex-col w-64 p-3 h-screen fixed left-0 top-0 z-30 select-none">
        <div className="glass flex-1 flex flex-col overflow-hidden">
          <div className="h-16 px-4 border-b border-[var(--surface-border)] flex items-center justify-between gap-2">
            <Link href="/teacher/dashboard" className="flex items-center gap-2.5 min-w-0">
              <img
                src={logoImg.src}
                alt="Logo ALGORA"
                className="w-8 h-8 rounded-[10px] object-cover shrink-0"
              />
              <div className="flex flex-col min-w-0">
                <span className="font-display leading-none text-base font-bold text-[var(--text)]">
                  ALGORA
                </span>
                <span className="text-[10px] text-[var(--text-2)] font-semibold tracking-wider uppercase mt-1">
                  Portal Guru
                </span>
              </div>
            </Link>
            <ThemeToggle compact />
          </div>

          <nav aria-label="Menu Portal Guru" className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
            <p className="px-3 text-[10px] font-bold text-[var(--text-2)] uppercase tracking-wider mb-2">
              Menu Utama
            </p>
            {navs.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between px-3.5 min-h-[44px] rounded-[10px] text-xs font-bold transition ${
                    isActive
                      ? "bg-[var(--red)] text-[var(--btn-primary-text)]"
                      : "text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--red-tint)]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </div>
                  {isActive && <ChevronRight className="w-3.5 h-3.5" />}
                </Link>
              );
            })}
          </nav>

          <div className="p-3 border-t border-[var(--surface-border)] space-y-1.5">
            <Link
              href="/"
              className="flex items-center gap-2.5 px-3.5 min-h-[44px] rounded-[10px] text-xs font-bold text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--red-tint)] transition"
            >
              <Home className="w-4 h-4" />
              <span>Beranda Siswa</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              suppressHydrationWarning
              className="w-full flex items-center gap-2.5 px-3.5 min-h-[44px] rounded-[10px] text-xs font-bold text-[var(--red-text)] hover:bg-[var(--red-tint)] transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar Akun</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Topbar Mobile */}
      <header className="md:hidden sticky top-0 z-30 px-3 pt-2">
        <div className="glass h-14 px-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setMobileOpen(true)}
              aria-label="Buka Menu"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[10px] text-[var(--text)] hover:bg-[var(--red-tint)] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link href="/teacher/dashboard" className="flex items-center gap-2">
              <img
                src={logoImg.src}
                alt="Logo ALGORA"
                className="w-7 h-7 rounded-[10px] object-cover shrink-0"
              />
              <span className="font-display font-bold text-[var(--text)] text-sm">
                ALGORA Guru
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-1.5">
            <ThemeToggle compact />
            <Link
              href="/"
              className="btn-secondary px-2.5 text-[11px] inline-flex items-center gap-1"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setMobileOpen(false)}
          />
          <div className="glass relative w-[280px] max-w-[85vw] h-full flex flex-col z-50 modal-enter rounded-l-none">
            <div className="h-14 px-4 border-b border-[var(--surface-border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img
                  src={logoImg.src}
                  alt="Logo ALGORA"
                  className="w-7 h-7 rounded-[10px] object-cover shrink-0"
                />
                <span className="font-display font-bold text-[var(--text)] text-sm">
                  ALGORA Guru
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup Menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[10px] text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
              {navs.map((item) => {
                const Icon = item.icon;
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between px-3.5 min-h-[44px] rounded-[10px] text-xs font-bold transition ${
                      isActive
                        ? "bg-[var(--red)] text-[var(--btn-primary-text)]"
                        : "text-[var(--text)] hover:bg-[var(--red-tint)]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <ChevronRight className="w-3.5 h-3.5" />}
                  </Link>
                );
              })}
            </div>

            <div className="p-3 border-t border-[var(--surface-border)] space-y-1.5">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 px-3 min-h-[44px] rounded-[10px] text-xs font-bold text-[var(--text-2)] hover:bg-[var(--red-tint)]"
              >
                <Home className="w-4 h-4" />
                <span>Beranda Siswa</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 min-h-[44px] rounded-[10px] text-xs font-bold text-[var(--red-text)] hover:bg-[var(--red-tint)] cursor-pointer text-left"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar Akun</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
