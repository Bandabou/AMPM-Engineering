"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

// Clicking copies the address, which engineers often prefer to an email app opening.
// The small label says so up front ("Copy") and confirms it ("Copied"). If the browser
// refuses clipboard access, it falls back to opening the email app.
export function CopyEmail({ email, className = "" }: { email: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={`group inline-flex flex-wrap items-baseline gap-x-3 gap-y-1 text-left [overflow-wrap:anywhere] ${className}`}
    >
      <span className="nav-underline">{email}</span>
      <span className="inline-flex items-center gap-1 font-mono text-[11px] tracking-[0.08em] uppercase opacity-60 transition-opacity duration-300 group-hover:opacity-100">
        {copied ? <Check size={12} strokeWidth={2} aria-hidden="true" /> : <Copy size={12} strokeWidth={1.5} aria-hidden="true" />}
        {/* Read out when it changes, so screen reader users hear the confirmation. */}
        <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      </span>
    </button>
  );
}
