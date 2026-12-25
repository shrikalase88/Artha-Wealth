import Link from "next/link";
import { ArthaBrandIcon } from "@/components/brand-icon";

export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground p-3 sm:p-4 font-sans flex flex-col justify-between gap-3">
      <div className="flex-1">{children}</div>
      <div className="flex items-center justify-between border-t border-zinc-200/80 dark:border-white/[0.08] pt-2 text-[10px] text-zinc-500 dark:text-zinc-400">
        <span>Educational tool only • Not investment advice</span>
        <Link
          href="https://artha-wealth.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-semibold text-zinc-700 dark:text-zinc-300 hover:text-blue-600"
        >
          <ArthaBrandIcon className="w-3.5 h-3.5" />
          <span>Powered by Artha Wealth</span>
        </Link>
      </div>
    </div>
  );
}
