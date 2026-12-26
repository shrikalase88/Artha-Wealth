"use client";

import Link from "next/link";
import { Clock, Globe, Home } from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";

interface FeedMetaDetail {
  source?: "live" | "partial" | "reference" | "fallback" | "syncing";
  provider?: string;
  delayNote?: string;
  asOf?: string;
}

export function TopBar() {
  const pathname = usePathname();
  const isDashboard = pathname === "/dashboard";
  const [mounted, setMounted] = useState(false);
  const [timeStr, setTimeStr] = useState("");
  const [dateStr, setDateStr] = useState("");
  const [feedMeta, setFeedMeta] = useState<FeedMetaDetail>({
    source: "syncing",
    delayNote: "Delayed quotes & AMFI EOD",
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

  const dotClass =
    feedMeta.source === "live"
      ? "bg-emerald-500 dark:bg-emerald-400"
      : feedMeta.source === "partial" || feedMeta.source === "reference"
      ? "bg-blue-500 dark:bg-blue-400"
      : "bg-amber-500 dark:bg-amber-400";

  const shortStatus =
    feedMeta.source === "live"
      ? "Feeds active"
      : feedMeta.source === "reference"
      ? "Reference feed"
      : feedMeta.source === "partial"
      ? "Partial feed"
      : feedMeta.source === "fallback"
      ? "Snapshot mode"
      : "Syncing";

  return (
    <header className="hidden lg:flex h-14 border-b border-zinc-200/90 dark:border-white/[0.08] bg-white/80 dark:bg-[#09090b]/80 backdrop-blur-xl px-8 items-center justify-between sticky top-0 z-40 w-full select-none transition-colors duration-200">
      <div className="flex items-center gap-3 text-xs text-zinc-600 dark:text-zinc-400 font-medium min-w-0">
        <Globe className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500 stroke-[1.8] shrink-0" />
        <span className="truncate">Global Markets · India · US · Europe · Asia</span>
        {isDashboard && (
          <>
            <span className="text-zinc-300 dark:text-zinc-700">|</span>
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 shrink-0"
              title={[feedMeta.provider, feedMeta.delayNote, feedMeta.asOf].filter(Boolean).join(" · ")}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
              <span>{shortStatus}</span>
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] border border-transparent hover:border-zinc-200/80 dark:hover:border-white/10 transition-all"
        >
          <Home className="h-3.5 w-3.5 stroke-[1.8]" />
          <span>Home</span>
        </Link>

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
