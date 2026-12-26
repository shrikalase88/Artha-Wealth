interface DataProvenanceBarProps {
  source?: "live" | "partial" | "fallback";
  isFallback?: boolean;
  provider?: string;
  delayNote?: string;
  asOf?: string;
}

function formatAsOf(raw?: string): string {
  if (!raw) return "24 Dec 2026";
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
  asOf,
}: DataProvenanceBarProps) {
  const effectiveState = isFallback && source === "fallback" ? "fallback" : source;
  const formattedAsOf = formatAsOf(asOf);

  const dotStyle =
    effectiveState === "live"
      ? "bg-emerald-500 dark:bg-emerald-400"
      : effectiveState === "partial"
      ? "bg-blue-500 dark:bg-blue-400"
      : "bg-amber-500 dark:bg-amber-400";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl border border-zinc-200/90 dark:border-white/[0.08] bg-white/80 dark:bg-zinc-900/50 text-[11px]">
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full shrink-0 ${dotStyle}`} aria-hidden="true" />
        <span className="font-medium text-zinc-700 dark:text-zinc-300">
          Source: <span className="font-semibold text-zinc-900 dark:text-white">{provider}</span>
        </span>
      </div>

      <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
        As of: <strong className="text-zinc-700 dark:text-zinc-200">{formattedAsOf}</strong>
      </span>
    </div>
  );
}
