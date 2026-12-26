"use client";

import { useState } from "react";
import { CheckCircle2, Mail, Send } from "lucide-react";
import { toast } from "sonner";

interface WaitlistFormProps {
  sourceLabel?: string;
  buttonText?: string;
  placeholder?: string;
  compact?: boolean;
}

export function WaitlistForm({
  sourceLabel = "Daily Market Brief & Email/Push Alerts Waitlist",
  buttonText = "Join Waitlist",
  placeholder = "you@example.com",
  compact = false,
}: WaitlistFormProps) {
  const [email, setEmail] = useState("");
  const [websiteTrap, setWebsiteTrap] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "daily_brief",
          email: trimmed,
          message: `Waitlist signup: ${sourceLabel}`,
          website_url: websiteTrap,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error || "Could not join waitlist right now.");
        return;
      }
      setSubmittedId(json.id);
      setEmail("");
      toast.success("You are on the early-access list!");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-xs font-medium">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>Added to beta list (Ref: {submittedId}). No spam, opt out anytime.</span>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={compact ? "flex flex-col sm:flex-row gap-2" : "flex flex-col sm:flex-row gap-2.5 max-w-md"}
    >
      <input
        type="text"
        tabIndex={-1}
        aria-hidden="true"
        value={websiteTrap}
        onChange={(e) => setWebsiteTrap(e.target.value)}
        className="hidden"
      />
      <div className="relative flex-1 min-w-0">
        <Mail className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={placeholder}
          aria-label="Email address for beta waitlist"
          className={`w-full pl-9 pr-3 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 ${
            compact ? "h-9" : "h-10.5"
          }`}
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 font-semibold text-xs px-4 shrink-0 hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer ${
          compact ? "h-9" : "h-10.5"
        }`}
      >
        <Send className="h-3.5 w-3.5" />
        <span>{submitting ? "Joining..." : buttonText}</span>
      </button>
    </form>
  );
}
