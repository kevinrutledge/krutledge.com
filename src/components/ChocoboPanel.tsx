"use client";

import { useCallback, useState } from "react";
import type * as echarts from "echarts";
import {
  CHOCOBO_THRESHOLDS,
  buildChocoboLadderOption,
  buildChocoboThresholdOption,
  type ChartPalette,
} from "@/lib/charts";
import { EChartCanvas } from "./EChartCanvas";

interface ChocoboPanelProps {
  mode?: "full" | "deck" | "article";
}

const UNLOCKED_OPTIONS: readonly (1 | 2 | 3 | 4)[] = [4, 3, 2, 1];

export function ChocoboPanel({ mode = "full" }: ChocoboPanelProps) {
  const [activeTab, setActiveTab] = useState<"ladder" | "policy">("ladder");
  const [unlockedTargets, setUnlockedTargets] = useState<1 | 2 | 3 | 4>(1);
  const [accelCount, setAccelCount] = useState<number>(34);

  const buildLadder = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption => buildChocoboLadderOption(palette),
    [],
  );

  const buildThreshold = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption =>
      buildChocoboThresholdOption(palette, unlockedTargets, accelCount),
    [unlockedTargets, accelCount],
  );

  const thresholdRank = CHOCOBO_THRESHOLDS[unlockedTargets][accelCount] ?? 50;
  const accelPoints = 55 + 5 * accelCount;
  const blockedByFourthLockBound = unlockedTargets === 1 && accelCount >= 32;
  const slotsNeededAtRank49 = Math.ceil((361 - 245 + accelCount) / 3);
  const isDeck = mode === "deck";
  const chartHeight = isDeck ? 250 : 300;

  return (
    <div className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] ${isDeck ? "p-4" : "p-4 sm:p-6"}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex max-w-full flex-wrap gap-1 rounded-lg bg-[var(--control-track)] p-1">
          <button
            type="button"
            aria-pressed={activeTab === "ladder"}
            onClick={() => setActiveTab("ladder")}
            className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
              activeTab === "ladder"
                ? "bg-[var(--surface)] text-[var(--ink)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
            style={{
              boxShadow: activeTab === "ladder" ? "inset 0 0 0 1px var(--border-strong)" : "none",
            }}
          >
            Probability Ladder
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "policy"}
            onClick={() => setActiveTab("policy")}
            className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
              activeTab === "policy"
                ? "bg-[var(--surface)] text-[var(--ink)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
            style={{
              boxShadow: activeTab === "policy" ? "inset 0 0 0 1px var(--border-strong)" : "none",
            }}
          >
            T(a, u) Lock Surface
          </button>
        </div>
      </div>

      {activeTab === "ladder" ? (
        <div>
          <EChartCanvas
            buildOption={buildLadder}
            height={chartHeight}
            minWidth={560}
            ariaLabel="Horizontal probability ladder comparing community continuous-feed myth, fixed-dump exact odds, fixed-deadline heuristic, and slot-aware MDP optima"
          />
          {!isDeck && (
            <p className="mt-4 max-w-[65ch] border-t border-[var(--border)] pt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
              <strong className="text-[var(--ink)]">Note:</strong> Exact probabilities come from
              conditioned Poisson(49) polynomial convolutions and backward induction over &lt;100k
              collapsed states. Monte Carlo (N = 10⁶, fixed seed) is used strictly for the
              non-causal offline prophet bound and fixed-deadline heuristic.
            </p>
          )}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-lg bg-[var(--surface-subtle)] p-4 lg:col-span-5">
            <div>
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                Unlocked Targets Remaining (u)
              </p>
              <div className="mt-2 grid grid-cols-4 gap-1 rounded-lg bg-[var(--control-track)] p-1">
                {UNLOCKED_OPTIONS.map((u) => {
                  const selected = unlockedTargets === u;
                  return (
                    <button
                      key={u}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setUnlockedTargets(u)}
                      className={`whitespace-nowrap rounded-md px-1 py-1.5 font-mono text-xs font-semibold transition-colors ${
                        selected
                          ? "bg-[var(--surface)] text-[var(--ink)]"
                          : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                      }`}
                      style={{
                        boxShadow: selected ? "inset 0 0 0 1px var(--border-strong)" : "none",
                      }}
                    >
                      u = {u}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="chocobo-accel-slider"
                  className="font-mono font-semibold text-[var(--ink)]"
                >
                  Acceleration a = {accelCount} ({accelPoints} pts)
                </label>
                <span className="font-mono font-semibold text-[var(--accent)]">
                  Lock ≥ R{thresholdRank}
                </span>
              </div>
              <input
                id="chocobo-accel-slider"
                type="range"
                min={0}
                max={39}
                step={1}
                value={accelCount}
                onChange={(e) => setAccelCount(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--accent)]"
              />
            </div>

            <div
              className="border-l-2 p-3.5 text-sm leading-relaxed"
              style={{
                borderLeftColor: blockedByFourthLockBound ? "var(--danger)" : "var(--positive)",
                backgroundColor: blockedByFourthLockBound
                  ? "var(--danger-soft)"
                  : "var(--positive-soft)",
              }}
            >
              <p className="font-mono text-xs font-semibold text-[var(--ink)]">
                {blockedByFourthLockBound
                  ? "Fourth-lock bound active (a ≤ 8r - 361)"
                  : `Lock windowed stat once Rank ≥ ${thresholdRank}`}
              </p>
              <p className="mt-1 text-sm text-[var(--ink)]">
                {blockedByFourthLockBound
                  ? `At a = ${accelCount} (${accelPoints} pts), locking the 4th target at Rank 49 needs ${slotsNeededAtRank49} slots when only 49 exist, forcing Rank 50.`
                  : `Higher Acceleration a or fewer unlocked targets u delays locking so subsequent rolls do not pad the dumped stat.`}
              </p>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <EChartCanvas
              buildOption={buildThreshold}
              height={chartHeight}
              minWidth={360}
              ariaLabel="Step chart of optimal lock threshold rank T(a, u) across Acceleration count a from 0 to 39 showing the fourth-lock slot feasibility boundary"
            />
          </div>
        </div>
      )}
    </div>
  );
}
