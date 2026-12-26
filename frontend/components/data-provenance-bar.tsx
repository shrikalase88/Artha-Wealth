import { AlertTriangle, CheckCircle2, Info } from "lucide-react";

interface DataProvenanceBarProps {
  source?: "live" | "partial" | "fallback";
  isFallback?: boolean;
  provider?: string;
  delayNote?: string;
  asOf?: string;
}

function formatAsOf(raw?: string): string {
  if (!raw) return "Baseline 24 Dec 2026";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DataProvenanceBar({
  source = "fallback",
  isFallback = true,
  provider = "Static Baseline Snapshot",
  delayNote = "Fallback Snapshot",
  asOf,
}: DataProvenanceBarProps) {
  const effectiveState = isFallback && source === "fallback" ? "fallback" : source;
  const formattedAsOf = formatAsOf(asOf);

  const badgeStyle =
    effectiveState === "live"
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
      : effectiveState === "partial"
      ? "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25"
      : "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25";

  const stateLabel =
    effectiveState === "live"
      ? "Live Feed"
      : effectiveState === "partial"
      ? "Partial Live + Fallback"
      : "Fallback Snapshot";

  const Icon =
    effectiveState === "live"
      ? CheckCircle2
      : effectiveState === "partial"
      ? Info
      : AlertTriangle;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl border border-zinc-200/90 dark:border-white/[0.08] bg-white/80 dark:bg-zinc-900/50 text-[11px]">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold border ${badgeStyle}`}>
          <Icon className="h-3 w-3 shrink-0" />
          {stateLabel}
        </span>
        <span className="font-medium text-zinc-700 dark:text-zinc-300">
          Source: <span className="font-semibold text-zinc-900 dark:text-white">{provider}</span>
        </span>
        <span className="hidden sm:inline text-zinc-300 dark:text-zinc-700">•</span>
        <span className="text-zinc-500 dark:text-zinc-400">{delayNote}</span>
      </div>

      <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
        As of: <strong className="text-zinc-700 dark:text-zinc-200">{formattedAsOf}</strong>
      </span>
    </div>
  );
}
