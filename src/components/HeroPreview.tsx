"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import type * as echarts from "echarts";
import {
  CLASSIFIER_DATA,
  evaluatePolicyPosting,
} from "@/domains/classifier/model";
import {
  FLEET_DATA,
  getBudgetSummary,
  type FleetBudgetPercent,
} from "@/domains/fleet/model";
import {
  TAGMEME_DATA,
  analyzeDraftAgainstProfile,
} from "@/domains/tagmeme/analyzer";
import { CHART_MONO_FONT, hexToRgba } from "@/lib/charts";
import { EChartCanvas, type ChartPalette } from "./EChartCanvas";

type PreviewTab = "fleet" | "classifier" | "tagmeme";

/**
 * Above-the-fold interactive preview on /.
 * Leads with Drive Fleet ECOD hardware telemetry and lets visitors manipulate
 * one interactive parameter per project immediately.
 */
export function HeroPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTab>("fleet");
  const [fleetBudget, setFleetBudget] = useState<FleetBudgetPercent>(1.0);
  const [yearsRequired, setYearsRequired] = useState<number>(9);
  const [tagmemePresetId, setTagmemePresetId] = useState<string>("target");

  const fleetSummary = useMemo(
    () => getBudgetSummary(fleetBudget, FLEET_DATA),
    [fleetBudget],
  );

  const classifierEval = useMemo(
    () =>
      evaluatePolicyPosting({
        yearsRequired,
        hasSeniorTerms: false,
        hasGradDegreeTerms: false,
        hasNewGradTerms: false,
      }),
    [yearsRequired],
  );

  const contrastPreset = useMemo(
    () => TAGMEME_DATA.presets.find((item) => item.id === "contrast"),
    [],
  );
  const activeTagmemePreset = useMemo(
    () =>
      TAGMEME_DATA.presets.find((item) => item.id === tagmemePresetId) ??
      TAGMEME_DATA.presets[0]!,
    [tagmemePresetId],
  );
  const tagmemeReport = useMemo(
    () =>
      analyzeDraftAgainstProfile(
        activeTagmemePreset.text,
        TAGMEME_DATA,
        activeTagmemePreset.priorId ? contrastPreset?.text : undefined,
      ),
    [activeTagmemePreset, contrastPreset],
  );

  const buildFleetPreview = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption => {
      const budgets = FLEET_DATA.budgets;
      return {
        animationDuration: 220,
        tooltip: {
          trigger: "axis",
          axisPointer: { type: "shadow" },
          backgroundColor: palette.surface,
          borderColor: palette.gridLine,
          textStyle: { color: palette.ink, fontSize: 12 },
          formatter: (rawParams: unknown) => {
            const list = Array.isArray(rawParams) ? rawParams : [];
            const first = list[0] as { dataIndex?: number } | undefined;
            const row = budgets[first?.dataIndex ?? 0];
            if (!row) {
              return "";
            }
            const lift = (row.ecodRecall - row.sumRecall) * 100;
            return [
              `<strong>${row.label} Monthly Review Budget</strong>`,
              `ECOD: <strong>${(row.ecodRecall * 100).toFixed(1)}%</strong> [${(row.ecodCiLow * 100).toFixed(1)}%, ${(row.ecodCiHigh * 100).toFixed(1)}%]`,
              `Counter sum: <strong>${(row.sumRecall * 100).toFixed(1)}%</strong> [${(row.sumCiLow * 100).toFixed(1)}%, ${(row.sumCiHigh * 100).toFixed(1)}%]`,
              `<span style="color:${palette.positive}">Gain: +${lift.toFixed(1)} pp</span>`,
            ].join("<br/>");
          },
        },
        legend: {
          top: 0,
          left: 0,
          textStyle: { color: palette.muted, fontSize: 12 },
          itemWidth: 10,
          itemHeight: 10,
        },
        grid: { top: 40, right: 18, bottom: 28, left: 44 },
        xAxis: {
          type: "category",
          data: budgets.map((row) => row.label),
          axisLine: { lineStyle: { color: palette.gridLine } },
          axisTick: { show: false },
          axisLabel: { color: palette.ink, fontSize: 12, fontWeight: 600 },
        },
        yAxis: {
          type: "value",
          min: 0,
          max: 48,
          axisLabel: { color: palette.muted, fontSize: 11, formatter: "{value}%" },
          splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
        },
        series: [
          {
            name: "ECOD (5 SMART counters)",
            type: "bar",
            barWidth: 26,
            data: budgets.map((row) => ({
              value: Number((row.ecodRecall * 100).toFixed(1)),
              itemStyle: {
                color: palette.accent,
                opacity: Math.abs(row.budgetPercent - fleetBudget) < 0.01 ? 1 : 0.72,
                borderRadius: [4, 4, 0, 0],
              },
            })),
            label: {
              show: true,
              position: "top",
              color: palette.ink,
              fontSize: 11,
              fontWeight: 600,
              fontFamily: CHART_MONO_FONT,
              formatter: "{c}%",
            },
          },
          {
            name: "Counter Sum",
            type: "bar",
            barWidth: 26,
            data: budgets.map((row) => ({
              value: Number((row.sumRecall * 100).toFixed(1)),
              itemStyle: {
                color: palette.muted,
                opacity: Math.abs(row.budgetPercent - fleetBudget) < 0.01 ? 0.85 : 0.7,
                borderRadius: [4, 4, 0, 0],
              },
            })),
            label: {
              show: true,
              position: "top",
              color: palette.muted,
              fontSize: 11,
              fontWeight: 600,
              fontFamily: CHART_MONO_FONT,
              formatter: "{c}%",
            },
          },
        ],
      };
    },
    [fleetBudget],
  );

  const buildClassifierPreview = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption => {
      return {
        animationDuration: 220,
        tooltip: {
          trigger: "axis",
          backgroundColor: palette.surface,
          borderColor: palette.gridLine,
          textStyle: { color: palette.ink, fontSize: 12 },
          formatter: (rawParams: unknown) => {
            const items = Array.isArray(rawParams) ? rawParams : [];
            const first = items[0] as { data?: [number, number] } | undefined;
            if (!first?.data) {
              return "";
            }
            const yr = first.data[0];
            const logOdds = first.data[1];
            const prob = 100 / (1 + Math.exp(-logOdds));
            return [
              `<strong>${yr} years required</strong>`,
              `Log-odds: <strong>${logOdds >= 0 ? "+" : ""}${logOdds.toFixed(2)}</strong>`,
              `Predicted probability: <strong>${prob.toFixed(1)}%</strong>`,
            ].join("<br/>");
          },
        },
        grid: { top: 24, right: 18, bottom: 32, left: 46 },
        xAxis: {
          type: "value",
          min: 0,
          max: 12,
          interval: 3,
          axisLabel: { color: palette.muted, fontSize: 11, formatter: "{value} yr" },
          splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
        },
        yAxis: {
          type: "value",
          min: -3,
          max: 5,
          interval: 2,
          axisLabel: { color: palette.muted, fontSize: 11 },
          splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
        },
        series: [
          {
            type: "line",
            symbol: "circle",
            symbolSize: 6,
            data: CLASSIFIER_DATA.yearsCurve.map((pt) => [pt.years, pt.logOdds]),
            lineStyle: { color: palette.accent, width: 2.5 },
            itemStyle: { color: palette.accent },
            markArea: {
              silent: true,
              data: [
                [
                  {
                    xAxis: 9,
                    itemStyle: {
                      color: hexToRgba(palette.danger, palette.isDark ? 0.12 : 0.09),
                    },
                    label: {
                      show: true,
                      position: "insideTopRight",
                      align: "right",
                      color: palette.danger,
                      fontSize: 11,
                      fontWeight: 600,
                      formatter: "+0.89 noise",
                    },
                  },
                  { xAxis: 12 },
                ],
              ],
            },
            markPoint: {
              symbol: "circle",
              symbolSize: 12,
              itemStyle: {
                color: classifierEval.inReach ? palette.positive : palette.danger,
                borderColor: palette.surface,
                borderWidth: 2,
              },
              data: [{ coord: [yearsRequired, Number(classifierEval.logOdds.toFixed(2))] }],
            },
          },
        ],
      };
    },
    [classifierEval.inReach, classifierEval.logOdds, yearsRequired],
  );

  return (
    <section
      aria-label="Interactive project previews"
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7"
    >
      {/* Tab Strip */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div role="tablist" aria-label="Featured interactive projects" className="flex flex-wrap gap-1.5">
          {[
            { id: "fleet" as const, num: "01", label: "Hardware Telemetry (ECOD)" },
            { id: "classifier" as const, num: "02", label: "ML Monotonicity Probe" },
            { id: "tagmeme" as const, num: "03", label: "Deterministic Stylometry" },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className="rounded-lg px-3 py-1.5 text-sm font-medium transition-colors"
                style={{
                  backgroundColor: active ? "var(--surface-subtle)" : "transparent",
                  color: active ? "var(--ink)" : "var(--ink-muted)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                <span className="mr-1.5 font-mono text-xs text-[var(--ink-muted)]">{tab.num}</span>
                {tab.label}
              </button>
            );
          })}
        </div>
        <p className="hidden font-mono text-xs text-[var(--ink-muted)] md:block">
          Live browser probes · try a parameter below
        </p>
      </div>

      {/* Tab 1: Drive Fleet ECOD */}
      {activeTab === "fleet" && (
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Backblaze Drive Stats · Held-Out Year (23 Models)
            </p>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-3xl font-bold tabular-nums text-[var(--ink)] sm:text-4xl">
                {fleetSummary.ecodRecallPct.toFixed(1)}%
              </span>
              <span className="font-mono text-sm font-semibold text-[var(--positive)]">
                vs {fleetSummary.sumRecallPct.toFixed(1)}% sum (+{fleetSummary.liftPercentagePoints.toFixed(1)} pp)
              </span>
            </div>
            <p className="text-[15px] leading-relaxed text-[var(--ink)]">
              Switch the monthly review budget to watch parameter-free ECOD over five SMART
              counters pull{" "}
              <strong className="font-semibold">
                {fleetSummary.relativeMultiplier.toFixed(2)}x
              </strong>{" "}
              ahead of ranking their sum (about{" "}
              {(Math.round(fleetSummary.checkpointsInspected / 500) * 500).toLocaleString()} drives
              at {fleetSummary.label.toLowerCase()}), with non-overlapping 95% Wilson intervals.
            </p>

            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[var(--control-track)] p-1">
              {([0.1, 0.5, 1.0] as const).map((budget) => {
                const selected = fleetBudget === budget;
                return (
                  <button
                    key={budget}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFleetBudget(budget)}
                    className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                      selected
                        ? "bg-[var(--surface)] text-[var(--ink)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                    style={{
                      boxShadow: selected ? "inset 0 0 0 1px var(--border-strong)" : "none",
                    }}
                  >
                    Top {budget.toFixed(1)}%
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-4 pt-2 text-sm font-medium">
              <Link href="/apps/drive-fleet-reliability/" className="font-semibold text-[var(--accent)] hover:underline">
                Explore all 23 drive models →
              </Link>
              <Link
                href="/projects/drive-fleet-reliability/?present=1"
                className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline"
              >
                Slide deck →
              </Link>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <EChartCanvas
              buildOption={buildFleetPreview}
              height={230}
              minWidth={360}
              ariaLabel="Interactive column chart comparing ECOD vs SMART counter-sum recall across 0.1%, 0.5%, and 1.0% inspection budgets"
            />
          </div>
        </div>
      )}

      {/* Tab 2: Classifier Monotonicity Probe */}
      {activeTab === "classifier" && (
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Job Posting Classifier · 0.950 Future Temporal F1
            </p>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-3xl font-bold tabular-nums text-[var(--ink)] sm:text-4xl">
                {(classifierEval.inReachProbability * 100).toFixed(1)}%
              </span>
              <span className="font-mono text-sm text-[var(--ink-muted)]">
                at {yearsRequired} yr (log-odds {classifierEval.logOdds >= 0 ? "+" : ""}
                {classifierEval.logOdds.toFixed(2)})
              </span>
            </div>
            <p className="text-[15px] leading-relaxed text-[var(--ink)]">
              Drag the floor from <strong className="font-semibold">5 to 6 years</strong> to see
              the -1.25 spline drop (bootstrap median -1.23), then slide from{" "}
              <strong className="font-semibold">9 to 12 years</strong> to see the +0.89 uptick
              (median +0.87) that exposed two mislabeled teacher postings.
            </p>
            <div className="space-y-1.5">
              <input
                type="range"
                aria-label="Required years of experience"
                min={0}
                max={12}
                step={1}
                value={yearsRequired}
                onChange={(event) => setYearsRequired(Number(event.target.value))}
                className="w-full accent-[var(--accent)]"
              />
              <div className="flex justify-between font-mono text-xs text-[var(--ink-muted)]">
                <span>0 yr</span>
                <span>5→6 cliff</span>
                <span>9→12 noise</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 pt-1 text-sm font-medium">
              <Link href="/apps/job-posting-classifier/" className="font-semibold text-[var(--accent)] hover:underline">
                Open full benchmark &amp; policy probe →
              </Link>
              <Link
                href="/projects/job-posting-classifier/?present=1"
                className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline"
              >
                Slide deck →
              </Link>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <EChartCanvas
              buildOption={buildClassifierPreview}
              height={230}
              minWidth={360}
              ariaLabel="B-spline years-of-experience log-odds curve highlighting the 9 to 12 year teacher mislabel break"
            />
          </div>
        </div>
      )}

      {/* Tab 3: Tagmeme Deterministic Referee */}
      {activeTab === "tagmeme" && (
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Tagmeme · 4.1 ms Warm Latency · stdio MCP Server
            </p>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-3xl font-bold tabular-nums text-[var(--ink)] sm:text-4xl">
                {tagmemeReport.axisPosition.toFixed(2)}
              </span>
              <span className="font-mono text-sm text-[var(--ink-muted)]">
                axis position (0 = contrast, 1 = target)
              </span>
            </div>
            <p className="text-[15px] leading-relaxed text-[var(--ink)]">
              Browser port scoring 11 of tagmeme&apos;s 14 structural and punctuation features
              deterministically with zero LLM calls, catching revisions that delete em dashes
              without fixing nominalizations or cadence.
            </p>
            <div className="inline-flex flex-wrap gap-1 rounded-lg bg-[var(--control-track)] p-1">
              {TAGMEME_DATA.presets.map((preset) => {
                const selected = tagmemePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTagmemePresetId(preset.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? "bg-[var(--surface)] text-[var(--ink)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                    style={{
                      boxShadow: selected ? "inset 0 0 0 1px var(--border-strong)" : "none",
                    }}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-4 pt-1 text-sm font-medium">
              <Link href="/apps/tagmeme/" className="font-semibold text-[var(--accent)] hover:underline">
                Open live stylometry analyzer →
              </Link>
              <Link
                href="/projects/tagmeme/?present=1"
                className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline"
              >
                Slide deck →
              </Link>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {/* Visual Directional Axis Gauge + Structural vs Surface Distance Strip */}
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
              {(() => {
                const clampedAxis = Math.max(-0.25, Math.min(1.15, tagmemeReport.axisPosition));
                const axisPct = ((clampedAxis + 0.25) / 1.4) * 100;
                const contrastPct = ((0 + 0.25) / 1.4) * 100;
                const targetPct = ((1 + 0.25) / 1.4) * 100;
                const structAway = tagmemeReport.deviations
                  .filter((d) => d.category === "structural")
                  .reduce((sum, d) => sum + d.awayZ, 0);
                const surfAway = tagmemeReport.deviations
                  .filter((d) => d.category === "surface")
                  .reduce((sum, d) => sum + d.awayZ, 0);
                const structWidth = Math.min(100, (structAway / 12) * 100);
                const surfWidth = Math.min(100, (surfAway / 12) * 100);
                const needleColor =
                  tagmemeReport.warnings.length > 0
                    ? "var(--warning)"
                    : tagmemeReport.axisPosition >= 0.5
                      ? "var(--positive)"
                      : "var(--accent)";
                return (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between font-mono text-xs text-[var(--ink-muted)]">
                        <span>Directional Contrast Axis</span>
                        <span className="font-semibold tabular-nums" style={{ color: needleColor }}>
                          axis {tagmemeReport.axisPosition >= 0 ? "+" : ""}
                          {tagmemeReport.axisPosition.toFixed(2)}
                        </span>
                      </div>
                      <svg
                        viewBox="0 0 420 44"
                        className="h-11 w-full"
                        role="img"
                        aria-label={`Directional axis gauge at ${tagmemeReport.axisPosition.toFixed(2)} between 0.0 contrast and 1.0 target`}
                      >
                        <line x1="16" y1="20" x2="404" y2="20" stroke="var(--border-strong)" strokeWidth="4" strokeLinecap="round" />
                        <line
                          x1={16 + (contrastPct / 100) * 388}
                          y1="11"
                          x2={16 + (contrastPct / 100) * 388}
                          y2="29"
                          stroke="var(--ink-muted)"
                          strokeWidth="1.5"
                        />
                        <text
                          x={16 + (contrastPct / 100) * 388}
                          y="41"
                          textAnchor="middle"
                          fill="var(--ink-muted)"
                          fontFamily="var(--font-mono, monospace)"
                          fontSize="10"
                        >
                          0.0 Contrast
                        </text>
                        <line
                          x1={16 + (targetPct / 100) * 388}
                          y1="11"
                          x2={16 + (targetPct / 100) * 388}
                          y2="29"
                          stroke="var(--positive)"
                          strokeWidth="1.5"
                        />
                        <text
                          x={16 + (targetPct / 100) * 388}
                          y="41"
                          textAnchor="middle"
                          fill="var(--positive)"
                          fontFamily="var(--font-mono, monospace)"
                          fontSize="10"
                        >
                          1.0 Target
                        </text>
                        <circle
                          cx={16 + (axisPct / 100) * 388}
                          cy="20"
                          r="7"
                          fill={needleColor}
                          stroke="var(--surface)"
                          strokeWidth="2"
                        />
                      </svg>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <div className="flex justify-between font-mono text-xs">
                          <span className="text-[var(--ink-muted)]">Structural drift</span>
                          <span className="font-semibold tabular-nums text-[var(--ink)]">
                            {structAway.toFixed(1)}z
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[var(--border)]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${structWidth}%`, backgroundColor: "var(--accent)" }}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between font-mono text-xs">
                          <span className="text-[var(--ink-muted)]">Surface drift</span>
                          <span className="font-semibold tabular-nums text-[var(--ink)]">
                            {surfAway.toFixed(1)}z
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[var(--border)]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${surfWidth}%`, backgroundColor: "var(--warning)" }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            <blockquote className="rounded-lg bg-[var(--surface-subtle)] p-5 text-[15px] leading-relaxed text-[var(--ink)]">
              &ldquo;{activeTagmemePreset.text}&rdquo;
            </blockquote>
            {tagmemeReport.warnings.length > 0 ? (
              <div
                className="border-l-2 py-2.5 pl-4 text-sm leading-relaxed"
                style={{
                  borderLeftColor: "var(--warning)",
                  backgroundColor: "var(--warning-soft)",
                }}
              >
                <span className="mr-2 font-mono text-xs font-semibold text-[var(--warning)]">
                  {tagmemeReport.warnings[0]!.code}
                </span>
                <span className="text-[var(--ink)]">{tagmemeReport.warnings[0]!.message}</span>
              </div>
            ) : (
              <div
                className="border-l-2 py-2.5 pl-4 text-sm leading-relaxed"
                style={{
                  borderLeftColor: "var(--positive)",
                  backgroundColor: "var(--positive-soft)",
                }}
              >
                <span className="font-semibold text-[var(--positive)]">
                  Clean structural alignment:
                </span>{" "}
                <span className="text-[var(--ink)]">
                  Burrows&apos;s Delta {tagmemeReport.burrowsDelta.toFixed(3)} · Cosine Delta{" "}
                  {tagmemeReport.cosineDelta.toFixed(3)} · Zero referee warnings.
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
