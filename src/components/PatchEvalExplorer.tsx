"use client";

import { useCallback, useMemo, useState } from "react";
import type * as echarts from "echarts";
import type { PatchSplitKey } from "@/contracts/showcase";
import {
  PATCH_EVAL_DATA,
  PATCH_SPLIT_LABELS,
  evaluateSplitAgainstPreCommittedRule,
} from "@/domains/patch-eval/model";
import { buildPatchEvalDiffOption } from "@/lib/charts";
import { EChartCanvas, type ChartPalette } from "./EChartCanvas";

const SPLIT_KEYS: readonly PatchSplitKey[] = ["grouped", "repo", "agent", "check68"];

interface PatchEvalExplorerProps {
  mode?: "full" | "deck" | "article";
}

export function PatchEvalExplorer({ mode = "full" }: PatchEvalExplorerProps) {
  const [selectedSplit, setSelectedSplit] = useState<PatchSplitKey>("grouped");
  const isDeck = mode === "deck";

  const audit = useMemo(
    () => evaluateSplitAgainstPreCommittedRule(selectedSplit, PATCH_EVAL_DATA),
    [selectedSplit],
  );

  const buildDiffOption = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption =>
      buildPatchEvalDiffOption(palette, selectedSplit, PATCH_EVAL_DATA),
    [selectedSplit],
  );

  const splitMeta = PATCH_SPLIT_LABELS[selectedSplit];

  return (
    <div className={isDeck ? "space-y-3" : "space-y-8"}>
      <section className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] ${isDeck ? "p-4" : "p-6"}`}>
        <div className={`${isDeck ? "mb-3" : "mb-6"} flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between`}>
          <div className="max-w-3xl">
            {!isDeck && (
              <>
                <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                  Pre-Committed Bootstrap Audit · {PATCH_EVAL_DATA.cleanPatches} Clean Patches ({PATCH_EVAL_DATA.wrongCleanPatches} Wrong)
                </p>
                <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
                  Churn ranks wrong patches at {audit.churnMultiplierOverChance.toFixed(1)}x chance,
                  while complex features rarely clear zero
                </h3>
              </>
            )}
          </div>

          <div
            role="group"
            aria-label="Select cross-validation split"
            className="inline-flex max-w-full shrink-0 flex-wrap items-center gap-1 rounded-lg bg-[var(--control-track)] p-1"
          >
            {SPLIT_KEYS.map((key) => {
              const active = selectedSplit === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedSplit(key)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[var(--surface)] text-[var(--ink)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                  style={{
                    boxShadow: active ? "inset 0 0 0 1px var(--border-strong)" : "none",
                  }}
                >
                  {key === "grouped"
                    ? "Grouped"
                    : key === "repo"
                      ? "Leave Repo"
                      : key === "agent"
                        ? "Leave Agent"
                        : "68 Check"}
                </button>
              );
            })}
          </div>
        </div>

        {/* Summary KPI Strip (single hairline container, zero nested boxes) */}
        <div className={`${isDeck ? "mb-3" : "mb-5"} grid overflow-hidden divide-y divide-[var(--border)] rounded-lg bg-[var(--surface-subtle)] sm:grid-cols-3 sm:divide-x sm:divide-y-0`}>
          <div className={isDeck ? "p-3" : "p-4"}>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Churn Baseline AP
            </p>
            <p className={`mt-1 font-mono ${isDeck ? "text-xl" : "text-2xl"} font-bold tabular-nums text-[var(--ink)]`}>
              {audit.churnAp.toFixed(3)}
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              {audit.churnMultiplierOverChance.toFixed(2)}x over {PATCH_EVAL_DATA.baseRate.toFixed(3)} chance
            </p>
          </div>

          <div
            className={isDeck ? "p-3" : "p-4"}
            style={{
              backgroundColor:
                audit.passedModels.length > 0 ? "var(--positive-soft)" : "transparent",
            }}
          >
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Models Clearing 95% CI &gt; 0
            </p>
            <p className={`mt-1 font-mono ${isDeck ? "text-xl" : "text-2xl"} font-bold tabular-nums text-[var(--ink)]`}>
              {audit.passedModels.length} of 4
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              {audit.passedModels.length > 0
                ? audit.passedModels.map((m) => m.name).join(", ")
                : "No feature table cleared the pre-committed rule on this split"}
            </p>
          </div>

          <div
            className={isDeck ? "p-3" : "p-4"}
            style={{
              backgroundColor:
                audit.significantlyWorseModels.length > 0
                  ? "var(--danger-soft)"
                  : "transparent",
            }}
          >
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Models Strictly Worse Than Churn
            </p>
            <p className={`mt-1 font-mono ${isDeck ? "text-xl" : "text-2xl"} font-bold tabular-nums text-[var(--ink)]`}>
              {audit.significantlyWorseModels.length}
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              {audit.significantlyWorseModels.length > 0
                ? `${audit.significantlyWorseModels.map((m) => m.name).join(", ")} (entire CI < 0)`
                : "All feature families stay within bootstrap overlap of churn"}
            </p>
          </div>
        </div>

        <p className={`${isDeck ? "mb-2" : "mb-3"} max-w-[65ch] text-sm leading-relaxed text-[var(--ink-muted)]`}>
          <strong className="text-[var(--ink)]">{splitMeta.title}:</strong> {splitMeta.meaning}
        </p>

        <EChartCanvas
          buildOption={buildDiffOption}
          height={isDeck ? 205 : 265}
          minWidth={540}
          ariaLabel="Forest plot of 95% paired bootstrap average precision differences over patch churn across feature tables"
        />

        {!isDeck && (
          <p className="mt-4 max-w-[65ch] border-t border-[var(--border)] pt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
            <strong className="text-[var(--ink)]">Method:</strong> Paired average-precision deltas
            relative to patch churn (<code className="font-mono text-[var(--ink)]">0.000</code>) with
            95% bootstrap intervals across {PATCH_EVAL_DATA.bootstrapDraws.toLocaleString()} issue
            resamples (n = {PATCH_EVAL_DATA.cleanPatches} clean patches,{" "}
            {PATCH_EVAL_DATA.wrongCleanPatches} wrong). Red intervals lie strictly below zero, and
            intervals crossing zero cannot confirm lift over churn at this sample size.
          </p>
        )}
      </section>
    </div>
  );
}
