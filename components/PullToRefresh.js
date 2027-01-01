// components/PullToRefresh.js
"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";

export default function PullToRefresh() {
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(0);
  const pulling = useRef(false);
  const threshold = 80;

  useEffect(() => {
    const onTouchStart = (e) => {
      if (window.scrollY === 0 && e.touches.length === 1) {
        startY.current = e.touches[0].clientY;
        pulling.current = true;
      }
    };

    const onTouchMove = (e) => {
      if (!pulling.current || refreshing) return;
      const diff = e.touches[0].clientY - startY.current;
      if (diff > 0 && window.scrollY === 0) {
        setPullDistance(Math.min(diff * 0.5, 110));
      } else {
        setPullDistance(0);
      }
    };

    const onTouchEnd = () => {
      if (!pulling.current) return;
      pulling.current = false;
      if (pullDistance >= threshold) {
        setRefreshing(true);
        window.location.reload();
      } else {
        setPullDistance(0);
      }
    };

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);

    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [pullDistance, refreshing]);

  if (pullDistance <= 10 && !refreshing) return null;

  return (
    <div
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 md:hidden pointer-events-none"
      style={{
        transform: `translate(-50%, ${Math.max(0, pullDistance - 30)}px)`,
      }}
    >
      <div className="glass px-3.5 py-2 rounded-full flex items-center gap-2 text-xs font-bold text-[var(--text)] shadow-md">
        <RefreshCw
          className={`w-3.5 h-3.5 text-[var(--red)] ${refreshing ? "animate-spin" : ""}`}
        />
        <span>
          {refreshing
            ? "Memuat ulang..."
            : pullDistance >= threshold
            ? "Lepas untuk memuat ulang"
            : "Tarik ke bawah untuk refresh"}
        </span>
      </div>
    </div>
  );
}
