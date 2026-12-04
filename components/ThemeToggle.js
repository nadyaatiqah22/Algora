// components/ThemeToggle.js
"use client";

import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

export default function ThemeToggle({ compact = false }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      suppressHydrationWarning
      aria-label={isDark ? "Ubah ke Mode Terang" : "Ubah ke Mode Gelap"}
      title={isDark ? "Ubah ke Mode Terang" : "Ubah ke Mode Gelap"}
      className="btn-secondary inline-flex items-center justify-center gap-2 px-3 min-w-[44px] min-h-[44px] text-xs cursor-pointer shrink-0"
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[var(--gold)]" />
      ) : (
        <Moon className="w-4 h-4 text-[var(--red-text)]" />
      )}
      {!compact && (
        <span className="hidden sm:inline font-semibold">
          {isDark ? "Terang" : "Gelap"}
        </span>
      )}
    </button>
  );
}
