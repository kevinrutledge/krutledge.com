"use client";

import { useState } from "react";
import type { ArchitectureLayer } from "@/contracts/showcase";

interface LayeredArchitectureProps {
  layers: readonly ArchitectureLayer[];
  layout?: "pipeline" | "portfolio";
}

/**
 * Interactive macro-to-micro layered block diagram inspired by semiconductor
 * and systems engineering architecture figures. Clicking any block isolates
 * its operational constraint, I/O boundary, and verified source deep link.
 */
export function LayeredArchitecture({
  layers,
  layout = "pipeline",
}: LayeredArchitectureProps) {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const active = layers[activeIndex] ?? layers[0];

  if (!active) {
    return null;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="grid divide-y divide-[var(--border)] sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
        {layers.map((layer, index) => {
          const isSelected = index === activeIndex;
          return (
            <button
              key={layer.id}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-pressed={isSelected}
              className={`group relative flex flex-col justify-between border-t-2 p-4 text-left transition-colors ${
                isSelected
                  ? "bg-[var(--surface-subtle)]"
                  : "bg-[var(--surface)] hover:bg-[var(--surface-subtle)]"
              }`}
              style={{
                borderTopColor: isSelected ? "var(--accent)" : "transparent",
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono text-xs font-semibold uppercase tracking-wider"
                    style={{ color: isSelected ? "var(--accent)" : "var(--ink-muted)" }}
                  >
                    {layer.stage}
                  </span>
                  {layout === "pipeline" && index < layers.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="hidden font-mono text-xs text-[var(--ink-muted)] lg:inline"
                    >
                      →
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[var(--ink)]">{layer.title}</p>
              </div>
              <p className="mt-3 font-mono text-xs font-medium text-[var(--ink-muted)]">
                {layer.metric}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Stage Deep-Dive Panel */}
      <div className="border-t border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                {active.stage} · {active.title}
              </p>
              {active.ioBoundary && (
                <span className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-xs text-[var(--ink-muted)]">
                  {active.ioBoundary}
                </span>
              )}
            </div>
            <p className="max-w-[65ch] text-[15px] leading-relaxed text-[var(--ink)]">
              {active.constraint}
            </p>
          </div>
          {active.sourceUrl ? (
            <a
              href={active.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 font-mono text-xs font-medium text-[var(--accent)] hover:underline"
            >
              {active.sourceHint} ↗
            </a>
          ) : (
            <span className="shrink-0 font-mono text-xs text-[var(--ink-muted)]">
              {active.sourceHint}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
