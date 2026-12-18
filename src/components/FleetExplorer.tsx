"use client";

import { useCallback, useMemo, useState } from "react";
import type * as echarts from "echarts";
import {
  FLEET_DATA,
  getBudgetSummary,
  type FleetBudgetPercent,
} from "@/domains/fleet/model";
import {
  CHART_MONO_FONT,
  buildFleetBudgetOption,
  buildFleetClusterOption,
  buildFleetDumbbellOption,
  hexToRgba,
} from "@/lib/charts";
import { EChartCanvas, type ChartPalette } from "./EChartCanvas";

const BUDGET_OPTIONS: readonly FleetBudgetPercent[] = [0.1, 0.5, 1.0];

interface FleetExplorerProps {
  mode?: "full" | "deck" | "article";
}

export function FleetExplorer({ mode = "full" }: FleetExplorerProps) {
  const [selectedBudget, setSelectedBudget] = useState<FleetBudgetPercent>(1.0);
  const [deckTab, setDeckTab] = useState<"budgets" | "parity" | "retirement">("budgets");

  const summary = useMemo(
    () => getBudgetSummary(selectedBudget, FLEET_DATA),
    [selectedBudget],
  );

  const buildBudgetOption = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption =>
      buildFleetBudgetOption(palette, selectedBudget, FLEET_DATA),
    [selectedBudget],
  );

  const buildClusterOption = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption =>
      buildFleetClusterOption(palette, selectedBudget, FLEET_DATA),
    [selectedBudget],
  );

  const buildModelLiftOption = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption =>
      buildFleetDumbbellOption(palette, selectedBudget, FLEET_DATA),
    [selectedBudget],
  );

  const buildRetirementOption = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption => {
      const points = FLEET_DATA.retirementByAge;
      const peakPoint = points.reduce(
        (best, item) => (item.healthyExitSharePct > best.healthyExitSharePct ? item : best),
        points[0]!,
      );

      return {
        animationDuration: 260,
        tooltip: {
          trigger: "axis",
          backgroundColor: palette.surface,
          borderColor: palette.gridLine,
          textStyle: { color: palette.ink, fontSize: 12 },
          formatter: (rawParams: unknown) => {
            const list = Array.isArray(rawParams) ? rawParams : [];
            const first = list[0] as { dataIndex?: number } | undefined;
            const pt = points[first?.dataIndex ?? 0];
            if (!pt) {
              return "";
            }
            return [
              `<strong>Drive age: ${pt.ageBucket}</strong>`,
              `Healthy fleet retirement share: <strong>${pt.healthyExitSharePct.toFixed(1)}%</strong>`,
              pt.note ? `<div style="margin-top:4px;color:${palette.muted}">${pt.note}</div>` : "",
            ].join("<br/>");
          },
        },
        grid: { top: 44, right: 24, bottom: 38, left: 54 },
        xAxis: {
          type: "category",
          data: points.map((pt) => pt.ageBucket),
          axisLine: { lineStyle: { color: palette.gridLine } },
          axisLabel: { color: palette.muted, fontSize: 12 },
        },
        yAxis: {
          type: "value",
          min: 0,
          max: 110,
          interval: 20,
          name: "Healthy exits (%)",
          nameTextStyle: { color: palette.muted, fontSize: 11 },
          axisLabel: {
            color: palette.muted,
            fontSize: 11,
            formatter: (val: number) => (val <= 100 ? `${val}%` : ""),
          },
          splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
        },
        series: [
          {
            name: "Healthy retirement share",
            type: "line",
            smooth: 0.2,
            symbol: "circle",
            symbolSize: 7,
            data: points.map((pt) => pt.healthyExitSharePct),
            lineStyle: { color: palette.warning, width: 2.5 },
            itemStyle: { color: palette.warning },
            areaStyle: {
              color: hexToRgba(palette.warning, palette.isDark ? 0.12 : 0.09),
            },
            markPoint: {
              symbol: "circle",
              symbolSize: 10,
              itemStyle: {
                color: palette.danger,
                borderColor: palette.surface,
                borderWidth: 2,
              },
              label: {
                show: true,
                position: "top",
                distance: 8,
                fontSize: 11,
                fontFamily: CHART_MONO_FONT,
                color: palette.danger,
                fontWeight: 600,
                formatter: `${peakPoint.healthyExitSharePct.toFixed(1)}%`,
              },
              data: [
                {
                  coord: [peakPoint.ageBucket, peakPoint.healthyExitSharePct],
                  value: `${peakPoint.healthyExitSharePct.toFixed(1)}%`,
                },
              ],
            },
          },
        ],
      };
    },
    [],
  );

  const haz = FLEET_DATA.hazardComparison;
  const isDeck = mode === "deck";

  return (
    <div className={isDeck ? "space-y-3" : "space-y-10"}>
      {isDeck && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex max-w-full flex-wrap gap-1 rounded-lg bg-[var(--control-track)] p-1">
            {(
              [
                { id: "budgets", label: "Recall by Budget" },
                { id: "parity", label: "23-Model Parity" },
                { id: "retirement", label: "Retirement & Hazard" },
              ] as const
            ).map((tab) => {
              const active = deckTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDeckTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--surface)] text-[var(--ink)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                  style={{
                    boxShadow: active ? "inset 0 0 0 1px var(--border-strong)" : "none",
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          {deckTab === "budgets" && (
            <div
              role="group"
              aria-label="Select monthly inspection budget"
              className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg bg-[var(--control-track)] p-1"
            >
              {BUDGET_OPTIONS.map((budget) => {
                const active = selectedBudget === budget;
                return (
                  <button
                    key={budget}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedBudget(budget)}
                    className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[var(--surface)] text-[var(--ink)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                    style={{
                      boxShadow: active ? "inset 0 0 0 1px var(--border-strong)" : "none",
                    }}
                  >
                    Top {budget.toFixed(1)}%
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Section 1: Interactive Budget Control + KPI Strip */}
      {(!isDeck || deckTab === "budgets") && (
      <section className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] ${isDeck ? "p-4" : "p-6"}`}>
        {!isDeck && (
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Held-Out Year ({FLEET_DATA.heldOutWindow}) · {FLEET_DATA.modelsEvaluated} Drive Models ·{" "}
              {FLEET_DATA.failuresWithin30Days.toLocaleString()} Failures
            </p>
            <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
              ECOD beats the SMART counter sum at every inspection budget with non-overlapping 95% Wilson intervals
            </h3>
          </div>

          <div
            role="group"
            aria-label="Select monthly inspection budget"
            className="inline-flex shrink-0 flex-wrap items-center gap-1 rounded-lg bg-[var(--control-track)] p-1"
          >
            {BUDGET_OPTIONS.map((budget) => {
              const active = selectedBudget === budget;
              return (
                <button
                  key={budget}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedBudget(budget)}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[var(--surface)] text-[var(--ink)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                  style={{
                    boxShadow: active ? "inset 0 0 0 1px var(--border-strong)" : "none",
                  }}
                >
                  Top {budget.toFixed(1)}%
                </button>
              );
            })}
          </div>
        </div>
        )}

        {/* KPI Strip (single hairline track, zero nested card boxes) */}
        <div
          className={`${isDeck ? "mb-4" : "mb-6"} grid overflow-hidden divide-y divide-[var(--border)] rounded-lg bg-[var(--surface-subtle)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x`}
        >
          <div className={`${isDeck ? "p-3" : "p-4"} sm:border-r sm:border-b sm:border-[var(--border)] lg:border-0`}>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              ECOD Recall ({summary.label})
            </p>
            <p className={`mt-1 font-mono ${isDeck ? "text-xl" : "text-2xl"} font-bold tabular-nums text-[var(--ink)]`}>
              {summary.ecodRecallPct.toFixed(1)}%
            </p>
            <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)]">
              95% CI [{summary.ecodCiLowPct.toFixed(1)}%, {summary.ecodCiHighPct.toFixed(1)}%]
            </p>
          </div>

          <div className={`${isDeck ? "p-3" : "p-4"} sm:border-b sm:border-[var(--border)] lg:border-0`}>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Counter-Sum Baseline
            </p>
            <p className={`mt-1 font-mono ${isDeck ? "text-xl" : "text-2xl"} font-bold tabular-nums text-[var(--ink)]`}>
              {summary.sumRecallPct.toFixed(1)}%
            </p>
            <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)]">
              95% CI [{summary.sumCiLowPct.toFixed(1)}%, {summary.sumCiHighPct.toFixed(1)}%]
            </p>
          </div>

          <div className={`${isDeck ? "p-3" : "p-4"} bg-[var(--positive-soft)] sm:border-r sm:border-[var(--border)] lg:border-0`}>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--positive)]">
              Net Failure Capture Gain
            </p>
            <p className={`mt-1 font-mono ${isDeck ? "text-xl" : "text-2xl"} font-bold tabular-nums text-[var(--positive)]`}>
              +{summary.liftPercentagePoints.toFixed(1)} pp
            </p>
            <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)]">
              {summary.relativeMultiplier.toFixed(2)}x baseline ·{" "}
              {summary.checkpointsInspected.toLocaleString()} drives
            </p>
          </div>

          <div className={isDeck ? "p-3" : "p-4"}>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Mean Average Precision
            </p>
            <p className={`mt-1 font-mono ${isDeck ? "text-xl" : "text-2xl"} font-bold tabular-nums text-[var(--ink)]`}>
              {FLEET_DATA.ecodMap.toFixed(3)}
            </p>
            <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)]">
              vs {FLEET_DATA.sumMap.toFixed(3)} sum ({FLEET_DATA.baseRatePercent}% base)
            </p>
          </div>
        </div>

        {/* Paired Charts: Pooled Budgets + Per-Model Breakdown */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-6">
            <p className="mb-2 font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Pooled Recall Across Review Budgets
            </p>
            <EChartCanvas
              buildOption={buildBudgetOption}
              height={isDeck ? 215 : 290}
              minWidth={380}
              ariaLabel="Grouped column chart comparing ECOD and SMART counter-sum 30-day failure recall across 0.1%, 0.5%, and 1.0% review budgets with 95% Wilson confidence intervals"
            />
          </div>

          <div className="min-w-0 lg:col-span-6">
            <p className="mb-2 font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Per-Model Recall Jump at {summary.label} (Dumbbell Lift)
            </p>
            <EChartCanvas
              buildOption={buildModelLiftOption}
              height={isDeck ? 215 : 290}
              minWidth={420}
              ariaLabel="Connected dumbbell plot comparing SMART counter-sum recall against ECOD recall for the top 8 gaining drive models"
            />
          </div>
        </div>

        {!isDeck && (
          <p className="mt-4 max-w-[65ch] border-t border-[var(--border)] pt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
            <strong className="text-[var(--ink)]">Method:</strong> 30-day failure recall across{" "}
            {FLEET_DATA.modelsEvaluated} held-out drive models ({FLEET_DATA.heldOutWindow},{" "}
            {FLEET_DATA.failuresWithin30Days.toLocaleString()} failures) with 95% Wilson intervals. In
            the dumbbell plot, hollow circles mark SMART counter-sum recall and filled dots mark ECOD
            inside the same {summary.label.toLowerCase()} inspection budget.
          </p>
        )}
      </section>
      )}

      {/* Section 1B: 23-Model Hardware-Family Cluster Scatter */}
      {(!isDeck || deckTab === "parity") && (
      <section className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] ${isDeck ? "p-4" : "p-6"}`}>
        {!isDeck && (
          <div className="mb-4 max-w-3xl">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              23-Model Hardware Cluster Parity · Bubble Size = Failure Count
            </p>
            <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
              All 7 models gaining more than +5 pp are Seagate 10-16 TB drives, while older 8 TB
              models sit below parity
            </h3>
          </div>
        )}
        <EChartCanvas
          buildOption={buildClusterOption}
          height={isDeck ? 260 : 310}
          minWidth={460}
          ariaLabel="Scatter plot of all 23 Backblaze drive models comparing SMART counter-sum recall on x against ECOD recall on y, colored by hardware family with a y=x parity diagonal"
        />
        {!isDeck && (
          <p className="mt-4 max-w-[65ch] border-t border-[var(--border)] pt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
            <strong className="text-[var(--ink)]">Note:</strong> Points above the dashed y = x
            diagonal indicate higher ECOD recall at the {summary.label} budget. Bubble area scales
            with held-out failure count, where cobalt marks models gaining more than +5 pp, red
            marks models below -5 pp, and gray marks drives near parity.
          </p>
        )}
      </section>
      )}

      {/* Section 2: Hazard Model & Retirement Wave */}
      {(!isDeck || deckTab === "retirement") && (
      <section className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] ${isDeck ? "p-4" : "p-6"}`}>
        {!isDeck && (
          <div className="mb-4 max-w-3xl">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Survival &amp; Data Hygiene Audit · 10 Quarters (25-32M Rows/Quarter)
            </p>
            <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
              Constant AFR ({haz.constantAfrDeviance} deviance) beat Weibull ({haz.weibullDeviance})
              because Backblaze retires aging drives before wear-out
            </h3>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <EChartCanvas
              buildOption={buildRetirementOption}
              height={isDeck ? 240 : 250}
              ariaLabel="Line chart showing healthy drive retirement share jumping from 0.6% at age 4 to 10.7% at age 6, 60.2% at age 8, and 95.1% at age 9"
            />
          </div>

          <div className="flex flex-col justify-center space-y-5 lg:col-span-5">
            <div className="border-l-2 border-[var(--border-strong)] pl-4">
              <p className="font-mono text-xs font-semibold text-[var(--ink)]">
                Held-out hazard test ({haz.modelsEvaluated} models, {haz.observedFailures.toLocaleString()} failures)
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                Constant AFR expected <strong className="text-[var(--ink)]">{haz.constantAfrExpected.toLocaleString()}</strong>{" "}
                failures (deviance <strong className="text-[var(--positive)]">{haz.constantAfrDeviance}</strong>), while
                Weibull over-predicted <strong className="text-[var(--ink)]">{haz.weibullExpected.toLocaleString()}</strong>{" "}
                (deviance <strong className="text-[var(--danger)]">{haz.weibullDeviance}</strong>) because fleet retirement
                removes old drives before failure rate accelerates.
              </p>
            </div>

            <div className="border-l-2 border-[var(--border-strong)] pl-4">
              <p className="font-mono text-xs font-semibold text-[var(--ink)]">
                SMART 9 power-on hour wrap bug
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                Older Seagate models wrap SMART 9 near{" "}
                <strong className="text-[var(--ink)]">{haz.smart9WrapThresholdHours.toLocaleString()} hr</strong> back to zero, so
                unwrapping drops above 10,000 hr cut discarded drives from{" "}
                <strong className="text-[var(--danger)]">{haz.droppedBeforeUnwrap.toLocaleString()}</strong> down to{" "}
                <strong className="text-[var(--positive)]">{haz.droppedAfterUnwrap}</strong>.
              </p>
            </div>
          </div>
        </div>
      </section>
      )}
    </div>
  );
}
