"use client";

import { useState } from "react";

interface CopyCommandProps {
  command: string;
  label?: string;
}

/**
 * Single-line CLI verification bar with one-click clipboard copy.
 */
export function CopyCommand({ command, label = "Reproduce locally" }: CopyCommandProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="min-w-0 rounded-lg border border-[var(--border)] bg-[var(--code-bg)] px-3.5 py-2.5">
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
          {label}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Command copied to clipboard" : `Copy ${label.toLowerCase()} command`}
          className="inline-flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
        >
          {copied ? (
            <svg
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 8.5 6.5 12 13 4.5" />
            </svg>
          ) : (
            <svg
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="5" y="5" width="9" height="9" rx="1.5" />
              <path d="M3.5 11H3a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 3 1h7a1.5 1.5 0 0 1 1.5 1.5V3" />
            </svg>
          )}
          <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <code className="block overflow-x-auto whitespace-nowrap text-xs text-[var(--ink)]">
        $ {command}
      </code>
    </div>
  );
}
