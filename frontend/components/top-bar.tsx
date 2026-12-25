"use client";

import { Clock, Globe, Info } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

interface FeedMetaDetail {
  source?: string;
  provider?: string;
  delayNote?: string;
}

export function TopBar() {
  const [mounted, setMounted] = useState(false);
  const [timeStr, setTimeStr] = useState("");
  const [dateStr, setDateStr] = useState("");
  const [feedMeta, setFeedMeta] = useState<FeedMetaDetail>({
    source: "syncing",
    delayNote: "Public Market & AMFI Feeds",
  });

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

  useEffect(() => {
    const onFeedMeta = (e: Event) => {
      const detail = (e as CustomEvent<FeedMetaDetail>).detail;
      if (detail) setFeedMeta(detail);
    };
    window.addEventListener("artha:feed-meta", onFeedMeta);
    return () => window.removeEventListener("artha:feed-meta", onFeedMeta);
  }, []);

  const isLive = feedMeta.source === "live";
  const isPartial = feedMeta.source === "partial";
  const statusDot = isLive
    ? "bg-emerald-500 dark:bg-emerald-400"
    : isPartial
    ? "bg-blue-500 dark:bg-blue-400"
    : "bg-amber-500 dark:bg-amber-400";

  return (
    <header className="hidden lg:flex h-14 border-b border-zinc-200/90 dark:border-white/[0.08] bg-white/80 dark:bg-[#09090b]/80 backdrop-blur-xl px-8 items-center justify-between sticky top-0 z-40 w-full select-none transition-colors duration-200">
      {/* Left side: Honest Feed Status & Region Scope */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/90 dark:border-white/[0.08] text-zinc-700 dark:text-zinc-300 text-xs font-medium shrink-0">
          <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
          <span>{feedMeta.delayNote || "Public Data Feeds"}</span>
        </div>
        <span className="text-zinc-300 dark:text-zinc-600 text-xs">•</span>
        <div className="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400 font-medium truncate">
          <Globe className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400 stroke-[1.8] shrink-0" />
          <span className="truncate">India • US • Europe • Asia</span>
        </div>
      </div>

      {/* Right side: Local Clock, Educational Disclosure & Theme Toggle */}
      <div className="flex items-center gap-3.5 shrink-0">
        {mounted && (
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-600 dark:text-zinc-400">
            <Clock className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500 stroke-[1.8]" />
            <span>{dateStr}</span>
            <span className="text-zinc-300 dark:text-zinc-600">•</span>
            <span className="text-zinc-900 dark:text-zinc-200 font-semibold">{timeStr}</span>
          </div>
        )}
        <Link
          href="/terms"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/90 dark:border-white/[0.08] text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-white/20 transition-colors"
          title="Educational & informational tool only — not SEBI-registered advice"
        >
          <Info className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 stroke-[1.8]" />
          <span>Educational Only</span>
        </Link>

        <ThemeToggle />
      </div>
    </header>
  );
}
