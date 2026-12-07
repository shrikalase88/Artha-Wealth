"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArthaBrandIcon } from "@/components/brand-icon";

export function GlobalSplashScreen() {
  const pathname = usePathname();
  const isAuthPage = pathname === "/login" || pathname === "/signup";

  const [isFadingOut, setIsFadingOut] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    if (isAuthPage) {
      setIsDismissed(true);
      return;
    }

    let isDone = false;
    const dismiss = () => {
      if (isDone) return;
      isDone = true;
      setIsFadingOut(true);
      setTimeout(() => {
        setIsDismissed(true);
      }, 220);
    };

    // Dismiss cleanly as soon as the active view paints
    const handleDashboardReady = () => {
      requestAnimationFrame(dismiss);
    };

    window.addEventListener("artha:dashboard-ready", handleDashboardReady);

    // Tight fallback cap so non-dashboard routes never stall
    const timer = setTimeout(dismiss, 450);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("artha:dashboard-ready", handleDashboardReady);
    };
  }, [isAuthPage]);

  if (isDismissed || !mounted) return null;

  return (
    <div
      id="root-splash-screen"
      aria-hidden="true"
      className={`fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-white dark:bg-[#09090b] text-zinc-900 dark:text-white select-none transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isFadingOut
          ? "opacity-0 scale-[1.02] pointer-events-none blur-[2px]"
          : "opacity-100 scale-100 pointer-events-auto"
      }`}
      style={{ willChange: "opacity, transform, filter" }}
    >
      {/* Subtle, restrained ambient radial light - Apple/Google style */}
      <div 
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full pointer-events-none opacity-40 dark:opacity-30 blur-[90px]"
        style={{
          background: "radial-gradient(circle, rgba(59, 130, 246, 0.16) 0%, rgba(16, 185, 129, 0.08) 50%, transparent 70%)"
        }}
      />

      {/* Main Center Content */}
      <div className="relative z-10 flex flex-col items-center">
        {/* Minimalist Titanium / Obsidian Icon Mark */}
        <div className="relative mb-6">
          <div className="relative flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200/90 dark:border-white/10 shadow-xl shadow-zinc-900/5 dark:shadow-2xl dark:shadow-black/80 backdrop-blur-xl">
            <ArthaBrandIcon className="w-9 h-9 sm:w-11 sm:h-11" />
          </div>
        </div>

        {/* Brand Typographic Lockup */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-2">
            <span className="text-xl sm:text-2xl font-bold tracking-[0.2em] text-zinc-900 dark:text-white uppercase font-sans">
              Artha
            </span>
            <span className="text-[10px] font-semibold tracking-[0.25em] text-zinc-600 dark:text-zinc-400 uppercase border border-zinc-200 dark:border-zinc-700/60 bg-zinc-100 dark:bg-zinc-800/50 px-2 py-0.5 rounded-md">
              Wealth
            </span>
          </div>
          <span className="text-[10px] font-medium tracking-[0.22em] text-zinc-500 uppercase mt-1">
            Global Market Intelligence
          </span>
        </div>

        {/* Minimal Precision Hairline Progress Bar */}
        <div className="w-28 sm:w-36 h-[2px] bg-zinc-200 dark:bg-zinc-800/80 rounded-full mt-7 overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-indigo-500 to-emerald-500 dark:from-blue-500 dark:via-indigo-400 dark:to-emerald-400 rounded-full animate-splash-progress" />
        </div>
      </div>
    </div>
  );
}
