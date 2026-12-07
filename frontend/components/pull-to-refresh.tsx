"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

const THRESHOLD_PX = 58;
const MAX_PULL_PX = 84;

export function PullToRefresh({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const startYRef = useRef<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const trackingRef = useRef(false);

  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isRefreshing || window.scrollY > 2) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("input, textarea, select, [data-no-ptr]")) return;

    startYRef.current = e.touches[0].clientY;
    startXRef.current = e.touches[0].clientX;
    trackingRef.current = true;
  };

  const onTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!trackingRef.current || startYRef.current === null || startXRef.current === null) return;
    if (window.scrollY > 2) {
      trackingRef.current = false;
      setPullDistance(0);
      return;
    }

    const dy = e.touches[0].clientY - startYRef.current;
    const dx = Math.abs(e.touches[0].clientX - startXRef.current);

    if (dy <= 0 || dx > dy * 0.85) {
      if (pullDistance > 0) setPullDistance(0);
      if (dx > 12) trackingRef.current = false;
      return;
    }

    // Apple-like rubber-band resistance
    const damped = Math.min(MAX_PULL_PX, Math.pow(dy, 0.82));
    setPullDistance(damped);
  };

  const onTouchEnd = () => {
    if (!trackingRef.current) return;
    trackingRef.current = false;
    startYRef.current = null;
    startXRef.current = null;

    if (pullDistance >= THRESHOLD_PX && !isRefreshing) {
      setIsRefreshing(true);
      setPullDistance(48);
      window.dispatchEvent(new CustomEvent("artha:refresh"));
      router.refresh();
      setTimeout(() => {
        setIsRefreshing(false);
        setPullDistance(0);
      }, 750);
    } else {
      setPullDistance(0);
    }
  };

  const progress = Math.min(1, pullDistance / THRESHOLD_PX);

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
      className="relative"
    >
      {/* Mobile Pull-to-Refresh Pill Indicator */}
      <div
        aria-hidden={pullDistance === 0 && !isRefreshing}
        className="flex items-center justify-center overflow-hidden transition-[height,opacity] duration-200 ease-out pointer-events-none"
        style={{
          height: pullDistance > 0 || isRefreshing ? `${Math.round(pullDistance)}px` : "0px",
          opacity: isRefreshing ? 1 : Math.min(1, progress * 1.15),
        }}
      >
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/95 dark:bg-zinc-900/95 border border-zinc-200/90 dark:border-white/10 shadow-sm text-[11px] font-medium text-zinc-700 dark:text-zinc-300 backdrop-blur-xl">
          <RefreshCw
            className={`h-3.5 w-3.5 text-blue-600 dark:text-blue-400 ${isRefreshing ? "animate-spin" : ""}`}
            style={
              isRefreshing
                ? undefined
                : { transform: `rotate(${Math.round(progress * 270)}deg)` }
            }
          />
          <span>
            {isRefreshing
              ? "Syncing live data..."
              : progress >= 1
              ? "Release to refresh"
              : "Pull to refresh"}
          </span>
        </div>
      </div>

      {children}
    </div>
  );
}
