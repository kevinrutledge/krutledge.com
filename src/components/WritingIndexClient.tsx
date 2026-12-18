"use client";

import Link from "next/link";
import { useState } from "react";

export interface WritingSummaryItem {
  slug: string;
  kind: "writing" | "notes";
  title: string;
  takeaway: string;
  category: string;
  publishedAt: string;
  readingMinutes: number;
}

interface WritingIndexClientProps {
  entries: readonly WritingSummaryItem[];
}

export function WritingIndexClient({ entries }: WritingIndexClientProps) {
  const [filter, setFilter] = useState<"all" | "writing" | "notes">("all");

  const visible =
    filter === "all" ? entries : entries.filter((entry) => entry.kind === filter);
  const essayCount = entries.filter((entry) => entry.kind === "writing").length;
  const noteCount = entries.filter((entry) => entry.kind === "notes").length;

  return (
    <div>
      <div
        role="group"
        aria-label="Filter writing by format"
        className="flex flex-wrap items-center gap-6 border-b border-[var(--border)] text-sm"
      >
        {(
          [
            { id: "all", label: `All (${entries.length})` },
            { id: "writing", label: `Essays (${essayCount})` },
            { id: "notes", label: `Field Notes (${noteCount})` },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              aria-pressed={active}
              className="-mb-px border-b-2 pb-2.5 font-medium transition-colors"
              style={{
                borderColor: active ? "var(--accent)" : "transparent",
                color: active ? "var(--ink)" : "var(--ink-muted)",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="divide-y divide-[var(--border)]">
        {visible.map((entry) => {
          const href =
            entry.kind === "notes" ? `/notes/${entry.slug}/` : `/writing/${entry.slug}/`;
          return (
            <article key={`${entry.kind}-${entry.slug}`} className="py-8 last:pb-0">
              <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-[var(--ink-muted)]">
                <span className="font-semibold uppercase text-[var(--ink)]">
                  {entry.kind === "notes" ? "Field Note" : entry.category}
                </span>
                <span>·</span>
                <span className="tabular-nums">{entry.publishedAt}</span>
                <span>·</span>
                <span>{entry.readingMinutes} min read</span>
              </div>
              <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-[var(--ink)]">
                <Link href={href} className="transition-colors hover:text-[var(--accent)]">
                  {entry.title}
                </Link>
              </h2>
              <p className="mt-2.5 max-w-[65ch] text-[15px] leading-relaxed text-[var(--ink-muted)]">
                {entry.takeaway}
              </p>
              <div className="mt-3.5">
                <Link href={href} className="text-sm font-semibold text-[var(--accent)] hover:underline">
                  {entry.kind === "notes" ? "Read note →" : "Read essay →"}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
