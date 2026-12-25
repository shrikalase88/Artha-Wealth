"use client";

import { Clock, Globe } from "lucide-react";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";

export function TopBar() {
  const [mounted, setMounted] = useState(false);
  const [timeStr, setTimeStr] = useState("");
  const [dateStr, setDateStr] = useState("");

  useEffect(() => {
    setMounted(true);
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
      setDateStr(
        now.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="hidden lg:flex h-14 border-b border-zinc-200/90 dark:border-white/[0.08] bg-white/80 dark:bg-[#09090b]/80 backdrop-blur-xl px-8 items-center justify-between sticky top-0 z-40 w-full select-none transition-colors duration-200">
      <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 font-medium min-w-0">
        <Globe className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400 stroke-[1.8] shrink-0" />
        <span className="truncate">Global Markets • India • US • Europe • Asia</span>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        {mounted && (
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-600 dark:text-zinc-400">
            <Clock className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500 stroke-[1.8]" />
            <span>{dateStr}</span>
            <span className="text-zinc-300 dark:text-zinc-600">•</span>
            <span className="text-zinc-900 dark:text-zinc-200 font-semibold">{timeStr}</span>
          </div>
        )}

        <ThemeToggle />
      </div>
    </header>
  );
}
