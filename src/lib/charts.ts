/**
 * Pure ECharts option builders and label-clearance geometry shared across
 * benchmark and telemetry figures so value labels never overlap bars or
 * confidence-interval whiskers in light or dark themes.
 */

import type * as echarts from "echarts";
import type {
  ApothecaryShowcase,
  ClassifierShowcase,
  FleetShowcase,
  PatchEvalShowcase,
  PatchSplitKey,
  TagmemeShowcase,
} from "@/contracts/showcase";
import type { ApothecaryMetricView } from "@/domains/apothecary/model";
import {
  buildFleetClusterPoints,
  rankTopModelLifts,
  type FleetBudgetPercent,
} from "@/domains/fleet/model";
import type { BrowserScoreReport } from "@/domains/tagmeme/analyzer";

export const CHART_SANS_FONT =
  '"Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
export const CHART_MONO_FONT =
  '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

export interface ChartPalette {
  isDark: boolean;
  ink: string;
  muted: string;
  gridLine: string;
  surface: string;
  solidInk: string;
  accent: string;
  positive: string;
  warning: string;
  danger: string;
}

export const LIGHT_PALETTE: ChartPalette = {
  isDark: false,
  ink: "#1a1f26",
  muted: "#4d5661",
  gridLine: "#d8dde3",
  surface: "#fdfefe",
  solidInk: "#ffffff",
  accent: "#1e50c8",
  positive: "#156a4e",
  warning: "#9a4a0a",
  danger: "#b42318",
};

export const DARK_PALETTE: ChartPalette = {
  isDark: true,
  ink: "#e4eaf5",
  muted: "#bcc6d9",
  gridLine: "#353f52",
  surface: "#1f2530",
  solidInk: "#111622",
  accent: "#98bcff",
  positive: "#85d9ad",
  warning: "#edc074",
  danger: "#fba3ad",
};

/**
 * Convert a 6-digit hex palette token to an rgba(...) tint so chart regions
 * track the active light/dark palette.
 */
export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Horizontal gap in F1 units between the upper bound of a bar/whisker and its text label.
 */
const CLASSIFIER_LABEL_CLEARANCE = 0.008;

/**
 * Vertical gap in percentage points between the upper bound of a bar/whisker and its text label.
 */
const FLEET_LABEL_CLEARANCE_PCT = 2.2;

/** Shared gap ratio between paired bars in grouped column and horizontal bar charts. */
const BAR_GAP_RATIO = 0.18;
const CLASSIFIER_BAR_WIDTH = 16;
const CLASSIFIER_COMPACT_BAR_WIDTH = 11;
const FLEET_BAR_WIDTH = 28;

/**
 * Compute exact pixel center offset for series 0 or 1 in a two-bar grouped chart
 * so CI whiskers and labels stay centered on each bar at every viewport width.
 */
export function barCenterOffsetPx(
  barWidth: number,
  barGapRatio: number,
  seriesIndex: 0 | 1,
): number {
  const halfDistance = (barWidth * (1 + barGapRatio)) / 2;
  return seriesIndex === 0 ? -halfDistance : halfDistance;
}

/**
 * Compute a label coordinate strictly beyond both the bar value and its upper CI whisker.
 */
export function computeClearLabelCoord(
  value: number,
  ciHigh: number | null,
  clearance: number,
): number {
  const upperBound = ciHigh !== null ? Math.max(value, ciHigh) : value;
  return upperBound + clearance;
}

interface CustomRenderApi {
  value: (idx: number) => number | string;
  coord: (pair: [number, number]) => [number, number];
}

/**
 * Build the grouped horizontal F1 benchmark chart with 95% bootstrap CI whiskers
 * and collision-free external value labels.
 */
export function buildClassifierBenchmarkOption(
  palette: ChartPalette,
  data: ClassifierShowcase,
  compact = false,
): echarts.EChartsCoreOption {
  const models = data.models;
  const categories = models.map((model) => model.name);
  const testSeriesName = `Held-out Test (n=${data.testHardRowCount})`;
  const temporalSeriesName = `Future Temporal (n=${data.temporalHardRowCount})`;
  const barWidth = compact ? CLASSIFIER_COMPACT_BAR_WIDTH : CLASSIFIER_BAR_WIDTH;

  const errorBars: Array<[number, number, number, number]> = [];
  // Row tuple: [labelX, categoryIndex, upperBound, textLabel, barOffsetPx]
  const valueLabels: Array<[number, number, number, string, number]> = [];
  const topBarOffsetPx = barCenterOffsetPx(barWidth, BAR_GAP_RATIO, 0);
  const bottomBarOffsetPx = barCenterOffsetPx(barWidth, BAR_GAP_RATIO, 1);

  models.forEach((model, index) => {
    const testUpper = model.testCiHigh !== null ? Math.max(model.testF1, model.testCiHigh) : model.testF1;
    const temporalUpper =
      model.temporalCiHigh !== null ? Math.max(model.temporalF1, model.temporalCiHigh) : model.temporalF1;

    valueLabels.push([
      computeClearLabelCoord(model.testF1, model.testCiHigh, CLASSIFIER_LABEL_CLEARANCE),
      index,
      testUpper,
      model.testF1.toFixed(3),
      topBarOffsetPx,
    ]);
    valueLabels.push([
      computeClearLabelCoord(model.temporalF1, model.temporalCiHigh, CLASSIFIER_LABEL_CLEARANCE),
      index,
      temporalUpper,
      model.temporalF1.toFixed(3),
      bottomBarOffsetPx,
    ]);

    if (model.testCiLow !== null && model.testCiHigh !== null) {
      errorBars.push([index, model.testCiLow, model.testCiHigh, topBarOffsetPx]);
    }
    if (model.temporalCiLow !== null && model.temporalCiHigh !== null) {
      errorBars.push([index, model.temporalCiLow, model.temporalCiHigh, bottomBarOffsetPx]);
    }
  });

  return {
    animationDuration: 260,
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: palette.surface,
      borderColor: palette.gridLine,
      textStyle: { color: palette.ink, fontSize: 12 },
      formatter: (rawParams: unknown) => {
        const list = Array.isArray(rawParams) ? rawParams : [];
        const first = list[0] as { dataIndex?: number } | undefined;
        if (first?.dataIndex === undefined) {
          return "";
        }
        const model = models[first.dataIndex];
        if (!model) {
          return "";
        }
        const testCi =
          model.testCiLow !== null && model.testCiHigh !== null
            ? ` [${model.testCiLow.toFixed(3)}, ${model.testCiHigh.toFixed(3)}]`
            : "";
        const tempCi =
          model.temporalCiLow !== null && model.temporalCiHigh !== null
            ? ` [${model.temporalCiLow.toFixed(3)}, ${model.temporalCiHigh.toFixed(3)}]`
            : "";
        return [
          `<strong>${model.name}</strong>`,
          `<div style="margin:4px 0;color:${palette.muted}">${model.shortMeaning}</div>`,
          `Held-out Test F1 (n=${data.testHardRowCount}): <strong>${model.testF1.toFixed(3)}</strong>${testCi}`,
          `Future Temporal F1 (n=${data.temporalHardRowCount}): <strong>${model.temporalF1.toFixed(3)}</strong>${tempCi}`,
        ].join("<br/>");
      },
    },
    legend: {
      top: 4,
      left: 0,
      data: [testSeriesName, temporalSeriesName],
      textStyle: { color: palette.muted, fontSize: 12 },
      itemWidth: 12,
      itemHeight: 12,
    },
    grid: {
      top: compact ? 42 : 52,
      right: 36,
      bottom: compact ? 34 : 36,
      left: 168,
    },
    xAxis: {
      type: "value",
      min: 0.65,
      max: 1.04,
      interval: 0.05,
      name: "F1 score (higher is better)",
      nameLocation: "middle",
      nameGap: 24,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        fontSize: 11,
        formatter: (val: number) => (val <= 1.001 ? val.toFixed(2) : ""),
      },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: categories,
      axisLine: { lineStyle: { color: palette.gridLine } },
      axisTick: { show: false },
      axisLabel: { color: palette.ink, fontSize: 12, fontWeight: 500 },
    },
    series: [
      {
        name: testSeriesName,
        type: "bar",
        barGap: "18%",
        barWidth,
        data: models.map((model) => model.testF1),
        itemStyle: { color: palette.accent, borderRadius: [0, 3, 3, 0] },
        label: { show: false },
      },
      {
        name: temporalSeriesName,
        type: "bar",
        barWidth,
        data: models.map((model) => model.temporalF1),
        itemStyle: { color: palette.positive, borderRadius: [0, 3, 3, 0] },
        label: { show: false },
      },
      {
        name: "95% Bootstrap CI",
        type: "custom",
        silent: true,
        z: 5,
        renderItem: (_params: unknown, api: CustomRenderApi) => {
          const categoryIdx = Number(api.value(0));
          const low = Number(api.value(1));
          const high = Number(api.value(2));
          const yOffsetPx = Number(api.value(3));

          const leftPt = api.coord([low, categoryIdx]);
          const rightPt = api.coord([high, categoryIdx]);
          const y = leftPt[1] + yOffsetPx;
          const cap = compact ? 3 : 4;

          return {
            type: "group",
            children: [
              {
                type: "line",
                shape: { x1: leftPt[0], y1: y, x2: rightPt[0], y2: y },
                style: { stroke: palette.surface, lineWidth: 3.5 },
              },
              {
                type: "line",
                shape: { x1: leftPt[0], y1: y - cap, x2: leftPt[0], y2: y + cap },
                style: { stroke: palette.surface, lineWidth: 3.5 },
              },
              {
                type: "line",
                shape: { x1: rightPt[0], y1: y - cap, x2: rightPt[0], y2: y + cap },
                style: { stroke: palette.surface, lineWidth: 3.5 },
              },
              {
                type: "line",
                shape: { x1: leftPt[0], y1: y, x2: rightPt[0], y2: y },
                style: { stroke: palette.ink, lineWidth: 1.5 },
              },
              {
                type: "line",
                shape: { x1: leftPt[0], y1: y - cap, x2: leftPt[0], y2: y + cap },
                style: { stroke: palette.ink, lineWidth: 1.5 },
              },
              {
                type: "line",
                shape: { x1: rightPt[0], y1: y - cap, x2: rightPt[0], y2: y + cap },
                style: { stroke: palette.ink, lineWidth: 1.5 },
              },
            ],
          };
        },
        data: errorBars,
      },
      {
        name: "Value Labels",
        type: "custom",
        silent: true,
        z: 6,
        renderItem: (_params: unknown, api: CustomRenderApi) => {
          const labelX = Number(api.value(0));
          const categoryIdx = Number(api.value(1));
          const text = String(api.value(3));
          const yOffsetPx = Number(api.value(4));
          const pt = api.coord([labelX, categoryIdx]);

          return {
            type: "text",
            style: {
              text,
              x: pt[0],
              y: pt[1] + yOffsetPx,
              fill: palette.ink,
              font: "600 11px 'Geist Mono', ui-monospace, monospace",
              textAlign: "left",
              textVerticalAlign: "middle",
            },
          };
        },
        data: valueLabels,
      },
    ],
  };
}

/**
 * Build the vertical ECOD vs SMART counter-sum recall chart with 95% Wilson CI whiskers
 * and collision-free value labels positioned strictly above each upper CI cap.
 */
export function buildFleetBudgetOption(
  palette: ChartPalette,
  selectedBudget: FleetBudgetPercent,
  data: FleetShowcase,
): echarts.EChartsCoreOption {
  const budgets = data.budgets;
  const categories = budgets.map((item) => item.label);
  const ecodSeriesName = "ECOD (5 SMART counters)";
  const sumSeriesName = "SMART Counter Sum";

  const errorBars: Array<[number, number, number, number]> = [];
  // Row tuple: [categoryIndex, labelY, upperBound, textLabel, barOffsetPx]
  const valueLabels: Array<[number, number, number, string, number]> = [];
  const leftBarOffsetPx = barCenterOffsetPx(FLEET_BAR_WIDTH, BAR_GAP_RATIO, 0);
  const rightBarOffsetPx = barCenterOffsetPx(FLEET_BAR_WIDTH, BAR_GAP_RATIO, 1);

  budgets.forEach((item, index) => {
    const ecodPct = item.ecodRecall * 100;
    const ecodHighPct = item.ecodCiHigh * 100;
    const sumPct = item.sumRecall * 100;
    const sumHighPct = item.sumCiHigh * 100;

    errorBars.push([index, item.ecodCiLow * 100, ecodHighPct, leftBarOffsetPx]);
    errorBars.push([index, item.sumCiLow * 100, sumHighPct, rightBarOffsetPx]);

    valueLabels.push([
      index,
      computeClearLabelCoord(ecodPct, ecodHighPct, FLEET_LABEL_CLEARANCE_PCT),
      Math.max(ecodPct, ecodHighPct),
      `${ecodPct.toFixed(1)}%`,
      leftBarOffsetPx,
    ]);
    valueLabels.push([
      index,
      computeClearLabelCoord(sumPct, sumHighPct, FLEET_LABEL_CLEARANCE_PCT),
      Math.max(sumPct, sumHighPct),
      `${sumPct.toFixed(1)}%`,
      rightBarOffsetPx,
    ]);
  });

  return {
    animationDuration: 260,
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: palette.surface,
      borderColor: palette.gridLine,
      textStyle: { color: palette.ink, fontSize: 12 },
      formatter: (rawParams: unknown) => {
        const list = Array.isArray(rawParams) ? rawParams : [];
        const first = list[0] as { dataIndex?: number } | undefined;
        if (first?.dataIndex === undefined) {
          return "";
        }
        const row = budgets[first.dataIndex];
        if (!row) {
          return "";
        }
        const lift = (row.ecodRecall - row.sumRecall) * 100;
        return [
          `<strong>${row.label} Monthly Review Budget</strong> (${row.checkpointsInspected.toLocaleString()} checkpoints)`,
          `ECOD (5 SMART counters): <strong>${(row.ecodRecall * 100).toFixed(1)}%</strong> [${(row.ecodCiLow * 100).toFixed(1)}%, ${(row.ecodCiHigh * 100).toFixed(1)}%]`,
          `Counter-sum baseline: <strong>${(row.sumRecall * 100).toFixed(1)}%</strong> [${(row.sumCiLow * 100).toFixed(1)}%, ${(row.sumCiHigh * 100).toFixed(1)}%]`,
          `<span style="color:${palette.positive}">Lift: +${lift.toFixed(1)} pp (non-overlapping 95% Wilson CIs)</span>`,
        ].join("<br/>");
      },
    },
    legend: {
      top: 4,
      left: 0,
      data: [ecodSeriesName, sumSeriesName],
      textStyle: { color: palette.muted, fontSize: 12 },
      itemWidth: 12,
      itemHeight: 12,
    },
    grid: { top: 56, right: 20, bottom: 36, left: 62 },
    xAxis: {
      type: "category",
      data: categories,
      axisLine: { lineStyle: { color: palette.gridLine } },
      axisTick: { show: false },
      axisLabel: { color: palette.ink, fontSize: 12, fontWeight: 600 },
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 52,
      interval: 10,
      name: "30-day recall (%)",
      nameLocation: "middle",
      nameGap: 44,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        fontSize: 11,
        formatter: (val: number) => (val <= 50 ? `${val}%` : ""),
      },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    series: [
      {
        name: ecodSeriesName,
        type: "bar",
        barGap: "18%",
        barWidth: FLEET_BAR_WIDTH,
        itemStyle: { color: palette.accent, borderRadius: [4, 4, 0, 0] },
        data: budgets.map((row) => ({
          value: Number((row.ecodRecall * 100).toFixed(1)),
          itemStyle: {
            color: palette.accent,
            opacity: Math.abs(row.budgetPercent - selectedBudget) < 0.01 ? 1 : 0.72,
            borderRadius: [4, 4, 0, 0],
          },
        })),
        label: { show: false },
      },
      {
        name: sumSeriesName,
        type: "bar",
        barWidth: FLEET_BAR_WIDTH,
        itemStyle: { color: palette.muted, borderRadius: [4, 4, 0, 0] },
        data: budgets.map((row) => ({
          value: Number((row.sumRecall * 100).toFixed(1)),
          itemStyle: {
            color: palette.muted,
            opacity: Math.abs(row.budgetPercent - selectedBudget) < 0.01 ? 0.85 : 0.7,
            borderRadius: [4, 4, 0, 0],
          },
        })),
        label: { show: false },
      },
      {
        name: "95% Wilson CI",
        type: "custom",
        silent: true,
        z: 5,
        renderItem: (_params: unknown, api: CustomRenderApi) => {
          const categoryIdx = Number(api.value(0));
          const low = Number(api.value(1));
          const high = Number(api.value(2));
          const xOffsetPx = Number(api.value(3));

          const bottomPt = api.coord([categoryIdx, low]);
          const topPt = api.coord([categoryIdx, high]);
          const x = bottomPt[0] + xOffsetPx;
          const cap = 4;

          return {
            type: "group",
            children: [
              {
                type: "line",
                shape: { x1: x, y1: bottomPt[1], x2: x, y2: topPt[1] },
                style: { stroke: palette.surface, lineWidth: 3.5 },
              },
              {
                type: "line",
                shape: { x1: x - cap, y1: bottomPt[1], x2: x + cap, y2: bottomPt[1] },
                style: { stroke: palette.surface, lineWidth: 3.5 },
              },
              {
                type: "line",
                shape: { x1: x - cap, y1: topPt[1], x2: x + cap, y2: topPt[1] },
                style: { stroke: palette.surface, lineWidth: 3.5 },
              },
              {
                type: "line",
                shape: { x1: x, y1: bottomPt[1], x2: x, y2: topPt[1] },
                style: { stroke: palette.ink, lineWidth: 1.5 },
              },
              {
                type: "line",
                shape: { x1: x - cap, y1: bottomPt[1], x2: x + cap, y2: bottomPt[1] },
                style: { stroke: palette.ink, lineWidth: 1.5 },
              },
              {
                type: "line",
                shape: { x1: x - cap, y1: topPt[1], x2: x + cap, y2: topPt[1] },
                style: { stroke: palette.ink, lineWidth: 1.5 },
              },
            ],
          };
        },
        data: errorBars,
      },
      {
        name: "Value Labels",
        type: "custom",
        silent: true,
        z: 6,
        renderItem: (_params: unknown, api: CustomRenderApi) => {
          const categoryIdx = Number(api.value(0));
          const labelY = Number(api.value(1));
          const text = String(api.value(3));
          const xOffsetPx = Number(api.value(4));
          const pt = api.coord([categoryIdx, labelY]);

          return {
            type: "text",
            style: {
              text,
              x: pt[0] + xOffsetPx,
              y: pt[1],
              fill: palette.ink,
              font: "600 11px 'Geist Mono', ui-monospace, monospace",
              textAlign: "center",
              textVerticalAlign: "bottom",
            },
          };
        },
        data: valueLabels,
      },
    ],
  };
}

/** Horizontal gap between the widest upper CI whisker across all models and the right-hand value column. */
const PATCH_DIFF_COLUMN_CLEARANCE = 0.022;

/**
 * Format a numeric delta with an explicit leading '+' or '-' sign so ECharts
 * tuple coercion can never strip positive signs.
 */
export function formatSignedDelta(delta: number, digits: number = 3): string {
  return `${delta >= 0 ? "+" : ""}${delta.toFixed(digits)}`;
}

/**
 * Build the horizontal 95% paired bootstrap difference forest plot for agent-patch-features:
 * - Zero-aligned x-axis ticks (-0.15 to +0.15 in 0.05 steps)
 * - Vertical baseline label strictly above the plot area (never inside bars/dots)
 * - Aligned right-hand tabular value column strictly beyond all CI whiskers and zero line
 */
export function buildPatchEvalDiffOption(
  palette: ChartPalette,
  split: PatchSplitKey,
  data: PatchEvalShowcase,
): echarts.EChartsCoreOption {
  const candidates = data.models.filter((model) => model.id !== "churn");
  const categories = candidates.map((model) => model.name);

  // Row tuple: [categoryIndex, ciLow, ciHigh, delta]
  const intervalRows: Array<[number, number, number, number]> = [];
  let maxUpperAcrossModels = 0;

  candidates.forEach((model, index) => {
    const entry = model.splits[split];
    if (!entry || entry.diffVsChurn === null || entry.diffLow === null || entry.diffHigh === null) {
      return;
    }
    intervalRows.push([index, entry.diffLow, entry.diffHigh, entry.diffVsChurn]);
    maxUpperAcrossModels = Math.max(maxUpperAcrossModels, entry.diffVsChurn, entry.diffHigh);
  });

  // Align all value labels in one clean column strictly past the widest whisker and x=0.
  const labelColumnX = Math.max(0.155, maxUpperAcrossModels + PATCH_DIFF_COLUMN_CLEARANCE);

  // Row tuple: [labelX, categoryIndex, upperBound, numericDelta]
  const labelRows: Array<[number, number, number, number]> = intervalRows.map(
    ([categoryIdx, , ciHigh, delta]) => [
      labelColumnX,
      categoryIdx,
      Math.max(delta, ciHigh),
      delta,
    ],
  );

  return {
    animationDuration: 240,
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: palette.surface,
      borderColor: palette.gridLine,
      textStyle: { color: palette.ink, fontSize: 12 },
      formatter: (rawParams: unknown) => {
        const list = Array.isArray(rawParams) ? rawParams : [];
        const first = list[0] as { dataIndex?: number } | undefined;
        if (first?.dataIndex === undefined) {
          return "";
        }
        const model = candidates[first.dataIndex];
        const entry = model?.splits[split];
        if (!model || !entry || entry.diffVsChurn === null || entry.diffLow === null || entry.diffHigh === null) {
          return "";
        }
        return [
          `<strong>${model.name}</strong>`,
          `<div style="margin:4px 0;color:${palette.muted}">${model.shortMeaning}</div>`,
          `Average precision: <strong>${entry.ap.toFixed(3)}</strong> [${entry.apLow.toFixed(3)}, ${entry.apHigh.toFixed(3)}]`,
          `Paired diff vs churn: <strong>${formatSignedDelta(entry.diffVsChurn)}</strong> [${formatSignedDelta(entry.diffLow)}, ${formatSignedDelta(entry.diffHigh)}]`,
        ].join("<br/>");
      },
    },
    grid: { top: 40, right: 28, bottom: 42, left: 215 },
    xAxis: {
      type: "value",
      min: -0.15,
      max: 0.25,
      interval: 0.05,
      name: "Paired AP difference vs churn (95% bootstrap CI)",
      nameLocation: "middle",
      nameGap: 26,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        fontSize: 11,
        formatter: (val: number) => {
          if (val > 0.151) {
            return "";
          }
          if (Math.abs(val) < 1e-6) {
            return "0.00";
          }
          return `${val > 0 ? "+" : ""}${val.toFixed(2)}`;
        },
      },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: categories,
      axisLine: { lineStyle: { color: palette.gridLine } },
      axisTick: { show: false },
      axisLabel: { color: palette.ink, fontSize: 12, fontWeight: 500 },
    },
    series: [
      {
        name: "Zero Line",
        type: "line",
        silent: true,
        data: [],
        markLine: {
          silent: true,
          symbol: "none",
          data: [
            {
              xAxis: 0,
              lineStyle: { color: palette.ink, width: 1.5, type: "solid" },
              label: {
                formatter: "Churn baseline (0.000)",
                position: "start",
                distance: 8,
                rotate: 0,
                color: palette.muted,
                fontSize: 11,
                fontWeight: 600,
              },
            },
          ],
        },
      },
      {
        name: "Paired 95% CI",
        type: "custom",
        z: 5,
        renderItem: (_params: unknown, api: CustomRenderApi) => {
          const categoryIdx = Number(api.value(0));
          const low = Number(api.value(1));
          const high = Number(api.value(2));
          const delta = Number(api.value(3));

          const leftPt = api.coord([low, categoryIdx]);
          const rightPt = api.coord([high, categoryIdx]);
          const midPt = api.coord([delta, categoryIdx]);
          const y = midPt[1];
          const color = low > 0 ? palette.positive : high < 0 ? palette.danger : palette.accent;

          return {
            type: "group",
            children: [
              {
                type: "line",
                shape: { x1: leftPt[0], y1: y, x2: rightPt[0], y2: y },
                style: { stroke: color, lineWidth: 2.5 },
              },
              {
                type: "line",
                shape: { x1: leftPt[0], y1: y - 5, x2: leftPt[0], y2: y + 5 },
                style: { stroke: color, lineWidth: 2 },
              },
              {
                type: "line",
                shape: { x1: rightPt[0], y1: y - 5, x2: rightPt[0], y2: y + 5 },
                style: { stroke: color, lineWidth: 2 },
              },
              {
                type: "circle",
                shape: { cx: midPt[0], cy: y, r: 5.5 },
                style: { fill: color, stroke: palette.surface, lineWidth: 1.5 },
              },
            ],
          };
        },
        data: intervalRows,
      },
      {
        name: "Value Labels",
        type: "custom",
        silent: true,
        z: 6,
        renderItem: (_params: unknown, api: CustomRenderApi) => {
          const labelX = Number(api.value(0));
          const categoryIdx = Number(api.value(1));
          const delta = Number(api.value(3));
          const pt = api.coord([labelX, categoryIdx]);

          return {
            type: "text",
            style: {
              text: formatSignedDelta(delta),
              x: pt[0],
              y: pt[1],
              fill: palette.ink,
              font: "600 11px 'Geist Mono', ui-monospace, monospace",
              textAlign: "left",
              textVerticalAlign: "middle",
            },
          };
        },
        data: labelRows,
      },
    ],
  };
}

/**
 * Build the 23-model hardware-family parity scatter plot using pre-attentive focus:
 * - Saturated cobalt for > +5 pp ECOD gainers (all 7 are Seagate 10-16 TB at Top 1%)
 * - Alert crimson for < -5 pp below-parity counter-examples
 * - Muted neutral gray for near-parity models (±5 pp)
 * - Direct on-chart region captions and hero model callouts so no hovering is needed
 */
export function buildFleetClusterOption(
  palette: ChartPalette,
  selectedBudget: FleetBudgetPercent,
  data: FleetShowcase,
): echarts.EChartsCoreOption {
  const points = buildFleetClusterPoints(selectedBudget, data);
  const gainers = points.filter((pt) => pt.liftPercentagePoints > 5);
  const losers = points.filter((pt) => pt.liftPercentagePoints < -5);
  const parity = points.filter(
    (pt) => pt.liftPercentagePoints >= -5 && pt.liftPercentagePoints <= 5,
  );

  // Pick up to 3 standout gainers + sharpest below-parity counter-example for direct labels.
  const topGainers = [...gainers]
    .sort((a, b) => b.liftPercentagePoints - a.liftPercentagePoints)
    .slice(0, 3);
  const topLoser = [...losers].sort((a, b) => a.liftPercentagePoints - b.liftPercentagePoints)[0];
  const heroModels = topLoser ? [...topGainers, topLoser] : topGainers;

  const maxAxis = 80;
  const gainerLabel = "ECOD gains > +5 pp";
  const loserLabel = "Counter sum wins (< -5 pp)";
  const parityLabel = "Near parity (±5 pp)";

  const toTuple = (pt: (typeof points)[number]) => [
    Number(pt.sumRecallPct.toFixed(1)),
    Number(pt.ecodRecallPct.toFixed(1)),
    pt.failures,
    pt.model,
    pt.family,
    pt.ecodCaught,
    pt.sumCaught,
    Number(pt.liftPercentagePoints.toFixed(1)),
  ];

  // Row tuple: [sumPct, ecodPct, lift, shortName, verticalShiftPx]
  const heroLabelRows: Array<[number, number, number, string, number]> = heroModels.map(
    (pt, index) => {
      const shortName = pt.model.replace(/^TOSHIBA /, "").replace(/^WDC /, "").replace(/^HGST /, "");
      const hasCloseNeighborAbove = heroModels.some(
        (other, otherIdx) =>
          otherIdx !== index &&
          other.ecodRecallPct >= pt.ecodRecallPct &&
          other.ecodRecallPct - pt.ecodRecallPct <= 8 &&
          Math.abs(other.sumRecallPct - pt.sumRecallPct) <= 12,
      );
      let verticalShiftPx = pt.liftPercentagePoints < 0 ? 18 : -15;
      if (pt.ecodRecallPct >= 66 || hasCloseNeighborAbove) {
        verticalShiftPx = 18;
      }
      return [
        Number(pt.sumRecallPct.toFixed(1)),
        Number(pt.ecodRecallPct.toFixed(1)),
        Number(pt.liftPercentagePoints.toFixed(1)),
        shortName,
        verticalShiftPx,
      ];
    },
  );

  return {
    animationDuration: 260,
    tooltip: {
      trigger: "item",
      backgroundColor: palette.surface,
      borderColor: palette.gridLine,
      textStyle: { color: palette.ink, fontSize: 12 },
      formatter: (raw: unknown) => {
        const param = raw as {
          value?: [number, number, number, string, string, number, number, number];
        };
        const val = param.value;
        if (!val || val.length < 8) {
          return "";
        }
        const [sumPct, ecodPct, failures, model, family, ecodCaught, sumCaught, lift] = val;
        return [
          `<strong>${model}</strong> <span style="color:${palette.muted}">(${family})</span>`,
          `ECOD at Top ${selectedBudget.toFixed(1)}%: <strong>${ecodPct.toFixed(1)}%</strong> (${ecodCaught}/${failures})`,
          `Counter sum: <strong>${sumPct.toFixed(1)}%</strong> (${sumCaught}/${failures})`,
          `<span style="color:${lift >= 0 ? palette.positive : palette.danger}">Lift: ${lift >= 0 ? "+" : ""}${lift.toFixed(1)} pp</span>`,
        ].join("<br/>");
      },
    },
    legend: {
      top: 2,
      left: 0,
      data: [gainerLabel, loserLabel, parityLabel],
      textStyle: { color: palette.muted, fontSize: 12 },
      itemWidth: 10,
      itemHeight: 10,
    },
    grid: { top: 48, right: 28, bottom: 44, left: 58 },
    xAxis: {
      type: "value",
      min: 0,
      max: maxAxis,
      interval: 20,
      name: "SMART Counter-Sum Recall (%)",
      nameLocation: "middle",
      nameGap: 26,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: { color: palette.muted, fontSize: 11, formatter: "{value}%" },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    yAxis: {
      type: "value",
      min: 0,
      max: maxAxis,
      interval: 20,
      name: "ECOD Recall (%)",
      nameLocation: "middle",
      nameGap: 42,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: { color: palette.muted, fontSize: 11, formatter: "{value}%" },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    series: [
      {
        name: "Parity (ECOD = Sum)",
        type: "line",
        silent: true,
        symbol: "none",
        data: [
          [0, 0],
          [maxAxis, maxAxis],
        ],
        lineStyle: { color: palette.muted, width: 1.5, type: "dashed" },
        markPoint: {
          silent: true,
          symbol: "rect",
          symbolSize: [1, 1],
          itemStyle: { color: "transparent" },
          data: [
            {
              coord: [12, 74],
              label: {
                show: true,
                formatter: "▲ ECOD beats counter sum",
                color: palette.accent,
                fontSize: 11,
                fontWeight: 600,
                align: "left",
              },
            },
            {
              coord: [64, 10],
              label: {
                show: true,
                formatter: "▼ Counter sum wins",
                color: palette.danger,
                fontSize: 11,
                fontWeight: 600,
                align: "center",
              },
            },
          ],
        },
      },
      {
        name: parityLabel,
        type: "scatter",
        z: 3,
        itemStyle: {
          color: palette.muted,
          opacity: 0.72,
          borderColor: palette.surface,
          borderWidth: 1,
        },
        symbolSize: (val: unknown) => {
          const arr = Array.isArray(val) ? val : [];
          const failures = Number(arr[2] ?? 20);
          return Math.max(8, Math.min(20, 6 + Math.sqrt(failures) * 0.75));
        },
        data: parity.map(toTuple),
      },
      {
        name: loserLabel,
        type: "scatter",
        z: 5,
        itemStyle: {
          color: palette.danger,
          opacity: 0.92,
          borderColor: palette.surface,
          borderWidth: 1.5,
        },
        symbolSize: (val: unknown) => {
          const arr = Array.isArray(val) ? val : [];
          const failures = Number(arr[2] ?? 20);
          return Math.max(10, Math.min(24, 7 + Math.sqrt(failures) * 0.9));
        },
        data: losers.map(toTuple),
      },
      {
        name: gainerLabel,
        type: "scatter",
        z: 6,
        itemStyle: {
          color: palette.accent,
          opacity: 0.94,
          borderColor: palette.surface,
          borderWidth: 1.5,
        },
        symbolSize: (val: unknown) => {
          const arr = Array.isArray(val) ? val : [];
          const failures = Number(arr[2] ?? 20);
          return Math.max(11, Math.min(26, 7 + Math.sqrt(failures) * 0.95));
        },
        data: gainers.map(toTuple),
      },
      {
        name: "Hero Model Labels",
        type: "custom",
        silent: true,
        z: 8,
        renderItem: (_params: unknown, api: CustomRenderApi) => {
          const sumPct = Number(api.value(0));
          const ecodPct = Number(api.value(1));
          const lift = Number(api.value(2));
          const shortName = String(api.value(3));
          const yShiftPx = Number(api.value(4));
          const pt = api.coord([sumPct, ecodPct]);
          const sign = lift >= 0 ? "+" : "";

          return {
            type: "text",
            style: {
              text: `${shortName} (${sign}${lift.toFixed(0)} pp)`,
              x: pt[0] + (sumPct < 15 ? 8 : 0),
              y: pt[1] + yShiftPx,
              fill: lift >= 0 ? palette.ink : palette.danger,
              font: "600 11px 'Geist Mono', ui-monospace, monospace",
              textAlign: sumPct < 15 ? "left" : "center",
              textVerticalAlign: "middle",
            },
          };
        },
        data: heroLabelRows,
      },
    ],
  };
}

/**
 * Connected Dumbbell Lift Plot: Counter Sum (hollow dot) to ECOD (solid dot)
 * with an aligned right-hand +pp column.
 */
export function buildFleetDumbbellOption(
  palette: ChartPalette,
  selectedBudget: FleetBudgetPercent,
  data: FleetShowcase,
): echarts.EChartsCoreOption {
  const topModels = rankTopModelLifts(selectedBudget, data, 8);
  const labels = topModels.map((row) => row.model);
  const maxDot = Math.max(
    60,
    ...topModels.map((row) => Math.max(row.ecodRecallPct, row.sumRecallPct)),
  );
  const labelColumnX = Math.max(82, Math.ceil(maxDot + 6));
  const xAxisMax = Math.max(100, labelColumnX + 20);

  // Row tuple: [categoryIndex, sumPct, ecodPct]
  const connectorRows: Array<[number, number, number]> = topModels.map((row, idx) => [
    idx,
    Number(row.sumRecallPct.toFixed(1)),
    Number(row.ecodRecallPct.toFixed(1)),
  ]);
  // Row tuple: [labelX, categoryIndex, maxDotX, liftPp]
  const liftLabelRows: Array<[number, number, number, number]> = topModels.map((row, idx) => [
    labelColumnX,
    idx,
    Number(Math.max(row.sumRecallPct, row.ecodRecallPct).toFixed(1)),
    Number(row.liftPercentagePoints.toFixed(1)),
  ]);

  return {
    animationDuration: 240,
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: palette.surface,
      borderColor: palette.gridLine,
      textStyle: { color: palette.ink, fontSize: 12 },
      formatter: (rawParams: unknown) => {
        const list = Array.isArray(rawParams) ? rawParams : [];
        const first = list[0] as { dataIndex?: number } | undefined;
        if (first?.dataIndex === undefined) {
          return "";
        }
        const row = topModels[first.dataIndex];
        if (!row) {
          return "";
        }
        return [
          `<strong>${row.model}</strong> (${row.failures} held-out failures)`,
          `SMART Counter Sum: <strong>${row.sumRecallPct.toFixed(1)}%</strong> (${row.sumCaught}/${row.failures})`,
          `ECOD at Top ${selectedBudget.toFixed(1)}%: <strong>${row.ecodRecallPct.toFixed(1)}%</strong> (${row.ecodCaught}/${row.failures})`,
          `<span style="color:${palette.positive}">Lift: +${row.liftPercentagePoints.toFixed(1)} pp</span>`,
        ].join("<br/>");
      },
    },
    legend: {
      top: 2,
      left: 0,
      data: ["SMART Counter Sum", "ECOD"],
      textStyle: { color: palette.muted, fontSize: 12 },
      itemWidth: 10,
      itemHeight: 10,
    },
    grid: { top: 38, right: 20, bottom: 36, left: 158 },
    xAxis: {
      type: "value",
      min: 0,
      max: xAxisMax,
      interval: 20,
      name: "Failures caught (%)",
      nameLocation: "middle",
      nameGap: 22,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        fontSize: 11,
        formatter: (val: number) => (val <= 80 ? `${val}%` : ""),
      },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: labels,
      axisLine: { lineStyle: { color: palette.gridLine } },
      axisTick: { show: false },
      axisLabel: { color: palette.ink, fontSize: 12, fontFamily: CHART_MONO_FONT },
    },
    series: [
      {
        name: "Lift Connectors",
        type: "custom",
        silent: true,
        z: 3,
        renderItem: (_params: unknown, api: CustomRenderApi) => {
          const idx = Number(api.value(0));
          const sumPct = Number(api.value(1));
          const ecodPct = Number(api.value(2));
          const leftPt = api.coord([sumPct, idx]);
          const rightPt = api.coord([ecodPct, idx]);

          return {
            type: "line",
            shape: { x1: leftPt[0], y1: leftPt[1], x2: rightPt[0], y2: rightPt[1] },
            style: {
              stroke: ecodPct >= sumPct ? palette.accent : palette.danger,
              lineWidth: 2.5,
              opacity: 0.75,
            },
          };
        },
        data: connectorRows,
      },
      {
        name: "SMART Counter Sum",
        type: "scatter",
        z: 5,
        symbolSize: 9,
        itemStyle: {
          color: palette.surface,
          borderColor: palette.muted,
          borderWidth: 2,
        },
        data: topModels.map((row, idx) => [Number(row.sumRecallPct.toFixed(1)), idx]),
      },
      {
        name: "ECOD",
        type: "scatter",
        z: 6,
        symbolSize: 10,
        itemStyle: {
          color: palette.accent,
          borderColor: palette.surface,
          borderWidth: 1.5,
        },
        data: topModels.map((row, idx) => [Number(row.ecodRecallPct.toFixed(1)), idx]),
      },
      {
        name: "Lift Labels",
        type: "custom",
        silent: true,
        z: 7,
        renderItem: (_params: unknown, api: CustomRenderApi) => {
          const labelX = Number(api.value(0));
          const idx = Number(api.value(1));
          const lift = Number(api.value(3));
          const pt = api.coord([labelX, idx]);

          return {
            type: "text",
            style: {
              text: `${lift >= 0 ? "+" : ""}${lift.toFixed(1)} pp`,
              x: pt[0],
              y: pt[1],
              fill: lift >= 0 ? palette.positive : palette.danger,
              font: "600 11px 'Geist Mono', ui-monospace, monospace",
              textAlign: "left",
              textVerticalAlign: "middle",
            },
          };
        },
        data: liftLabelRows,
      },
    ],
  };
}

/**
 * Build the held-out Calibration (Reliability) Diagram for job-posting-classifier:
 * compares mean predicted probability vs observed positive rate across 10 bins
 * against y = x perfect calibration, with bubble size = bin count and a top-placed
 * vertical operating threshold line.
 */
export function buildClassifierCalibrationOption(
  palette: ChartPalette,
  data: ClassifierShowcase,
): echarts.EChartsCoreOption {
  const cal = data.calibration;
  const thresholdPct = Number((cal.threshold * 100).toFixed(1));

  return {
    animationDuration: 260,
    tooltip: {
      trigger: "item",
      backgroundColor: palette.surface,
      borderColor: palette.gridLine,
      textStyle: { color: palette.ink, fontSize: 12 },
      formatter: (raw: unknown) => {
        const param = raw as { value?: [number, number, number, string] };
        const val = param.value;
        if (!val || val.length < 4) {
          return "";
        }
        const [predPct, obsPct, count, binLabel] = val;
        const gap = obsPct - predPct;
        return [
          `<strong>Predicted bin ${binLabel}</strong> (n = ${count.toLocaleString()})`,
          `Mean predicted probability: <strong>${predPct.toFixed(1)}%</strong>`,
          `Observed positive rate: <strong>${obsPct.toFixed(1)}%</strong>`,
          `Calibration gap: <strong>${gap >= 0 ? "+" : ""}${gap.toFixed(1)} pp</strong>`,
        ].join("<br/>");
      },
    },
    legend: {
      top: 2,
      left: 0,
      data: ["Served ONNX bundle", "Perfect calibration (y = x)"],
      textStyle: { color: palette.muted, fontSize: 12 },
      itemWidth: 12,
      itemHeight: 10,
    },
    grid: { top: 52, right: 24, bottom: 44, left: 58 },
    xAxis: {
      type: "value",
      min: 0,
      max: 100,
      interval: 20,
      name: "Mean predicted probability (%)",
      nameLocation: "middle",
      nameGap: 26,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: { color: palette.muted, fontSize: 11, formatter: "{value}%" },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 100,
      interval: 20,
      name: "Observed positive rate (%)",
      nameLocation: "middle",
      nameGap: 42,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: { color: palette.muted, fontSize: 11, formatter: "{value}%" },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    series: [
      {
        name: "Perfect calibration (y = x)",
        type: "line",
        silent: true,
        symbol: "none",
        data: [
          [0, 0],
          [100, 100],
        ],
        lineStyle: { color: palette.muted, width: 1.5, type: "dashed" },
        markLine: {
          silent: true,
          symbol: "none",
          data: [
            {
              xAxis: thresholdPct,
              lineStyle: { color: palette.positive, width: 1.5, type: "solid" },
              label: {
                formatter: `Operating threshold (${thresholdPct}%)`,
                position: "end",
                distance: 8,
                rotate: 0,
                color: palette.positive,
                fontSize: 11,
                fontWeight: 600,
              },
            },
          ],
        },
      },
      {
        name: "Served ONNX bundle",
        type: "line",
        smooth: false,
        symbol: "circle",
        symbolSize: (val: unknown) => {
          const arr = Array.isArray(val) ? val : [];
          const count = Number(arr[2] ?? 30);
          return Math.max(7, Math.min(22, 5 + Math.log10(count + 1) * 4.5));
        },
        lineStyle: { color: palette.accent, width: 2.2 },
        itemStyle: {
          color: palette.accent,
          borderColor: palette.surface,
          borderWidth: 1.5,
        },
        data: cal.bins.map((bin) => [
          Number((bin.meanPredicted * 100).toFixed(1)),
          Number((bin.observedRate * 100).toFixed(1)),
          bin.count,
          bin.binLabel,
        ]),
      },
    ],
  };
}

/**
 * Build the 2D Structural vs Surface alignment cluster scatter plot for tagmeme,
 * with direct quadrant titles (Clear Target Prose, Stiff Contrast Prose, Cosmetic Edit Trap)
 * and either the active revision trajectory or a subtle reference ghost jump on frame 1.
 */
export function buildTagmemeClusterOption(
  palette: ChartPalette,
  profile: TagmemeShowcase,
  current: BrowserScoreReport,
  prior?: BrowserScoreReport,
): echarts.EChartsCoreOption {
  const targetPts = profile.corpusPoints.filter((pt) => pt.group === "target");
  const contrastPts = profile.corpusPoints.filter((pt) => pt.group === "contrast");
  const hasSurfaceOnlyWarning = current.warnings.some((item) => item.code === "surface_only");

  const axisExtent = 1.6;
  const clampedCurrX = Math.max(-axisExtent, Math.min(axisExtent, current.structuralAlignmentZ));
  const clampedCurrY = Math.max(-axisExtent, Math.min(axisExtent, current.surfaceAlignmentZ));

  const series: echarts.EChartsCoreOption[] = [
    {
      name: "Quadrant Guides",
      type: "line",
      silent: true,
      data: [],
      markLine: {
        silent: true,
        symbol: "none",
        lineStyle: { color: palette.gridLine, width: 1.5, type: "dashed" },
        label: { show: false },
        data: [{ xAxis: 0 }, { yAxis: 0 }],
      },
      markArea: {
        silent: true,
        data: [
          [
            {
              xAxis: -axisExtent,
              yAxis: 0,
              itemStyle: {
                color: hexToRgba(palette.warning, palette.isDark ? 0.09 : 0.08),
              },
              label: {
                show: true,
                position: "insideTopLeft",
                color: palette.warning,
                fontSize: 11,
                fontWeight: 600,
                formatter: "Cosmetic Edit Trap",
              },
            },
            { xAxis: 0, yAxis: axisExtent },
          ],
          [
            {
              xAxis: 0,
              yAxis: 0,
              itemStyle: {
                color: hexToRgba(palette.positive, palette.isDark ? 0.06 : 0.05),
              },
              label: {
                show: true,
                position: "insideTopRight",
                color: palette.positive,
                fontSize: 11,
                fontWeight: 600,
                formatter: "Clear Target Prose",
              },
            },
            { xAxis: axisExtent, yAxis: axisExtent },
          ],
          [
            {
              xAxis: -axisExtent,
              yAxis: -axisExtent,
              itemStyle: {
                color: hexToRgba(palette.danger, palette.isDark ? 0.06 : 0.05),
              },
              label: {
                show: true,
                position: "insideBottomLeft",
                color: palette.danger,
                fontSize: 11,
                fontWeight: 600,
                formatter: "Stiff Contrast Prose",
              },
            },
            { xAxis: 0, yAxis: 0 },
          ],
        ],
      },
    },
    {
      name: `Target corpus (${targetPts.length})`,
      type: "scatter",
      symbolSize: 11,
      itemStyle: { color: palette.positive, borderColor: palette.surface, borderWidth: 1.5 },
      data: targetPts.map((pt) => [pt.structuralZ, pt.surfaceZ, pt.label]),
    },
    {
      name: `Contrast corpus (${contrastPts.length})`,
      type: "scatter",
      symbolSize: 11,
      itemStyle: { color: palette.danger, borderColor: palette.surface, borderWidth: 1.5 },
      data: contrastPts.map((pt) => [pt.structuralZ, pt.surfaceZ, pt.label]),
    },
  ];

  if (prior) {
    const clampedPriorX = Math.max(-axisExtent, Math.min(axisExtent, prior.structuralAlignmentZ));
    const clampedPriorY = Math.max(-axisExtent, Math.min(axisExtent, prior.surfaceAlignmentZ));
    series.push({
      name: "Revision trajectory",
      type: "line",
      symbol: "circle",
      symbolSize: 7,
      lineStyle: { color: palette.warning, width: 2.2, type: "dashed" },
      itemStyle: { color: palette.warning },
      data: [
        [Number(clampedPriorX.toFixed(3)), Number(clampedPriorY.toFixed(3)), "Prior draft"],
        [Number(clampedCurrX.toFixed(3)), Number(clampedCurrY.toFixed(3)), "Current draft"],
      ],
    });
  } else {
    // Subtle reference trajectory so first-time readers immediately see how surface-only edits fail.
    series.push({
      name: "Reference trap path",
      type: "line",
      silent: true,
      symbol: "circle",
      symbolSize: 5,
      lineStyle: { color: palette.warning, width: 1.5, type: "dotted", opacity: 0.8 },
      itemStyle: { color: palette.warning, opacity: 0.8 },
      data: [
        [-0.93, -0.98],
        [-0.54, 1.0],
      ],
    });
  }

  series.push({
    name: "Active draft",
    type: "scatter",
    symbol: "diamond",
    symbolSize: 16,
    z: 8,
    itemStyle: {
      color: hasSurfaceOnlyWarning ? palette.warning : palette.accent,
      borderColor: palette.surface,
      borderWidth: 2,
    },
    data: [[Number(clampedCurrX.toFixed(3)), Number(clampedCurrY.toFixed(3)), "Active draft"]],
  });

  return {
    animationDuration: 240,
    tooltip: {
      trigger: "item",
      backgroundColor: palette.surface,
      borderColor: palette.gridLine,
      textStyle: { color: palette.ink, fontSize: 12 },
      formatter: (raw: unknown) => {
        const param = raw as { seriesName?: string; value?: [number, number, string] };
        const val = param.value;
        if (!val) {
          return "";
        }
        return [
          `<strong>${val[2] ?? param.seriesName}</strong>`,
          `Structural alignment: <strong>${val[0] >= 0 ? "+" : ""}${val[0].toFixed(2)}σ</strong>`,
          `Surface alignment: <strong>${val[1] >= 0 ? "+" : ""}${val[1].toFixed(2)}σ</strong>`,
        ].join("<br/>");
      },
    },
    legend: {
      top: 2,
      left: 0,
      data: [
        `Target corpus (${targetPts.length})`,
        `Contrast corpus (${contrastPts.length})`,
        "Active draft",
      ],
      textStyle: { color: palette.muted, fontSize: 12 },
      itemWidth: 10,
      itemHeight: 10,
    },
    grid: { top: 44, right: 20, bottom: 44, left: 56 },
    xAxis: {
      type: "value",
      min: -axisExtent,
      max: axisExtent,
      interval: 0.8,
      name: "Structural alignment (← stiff contrast | clear target →)",
      nameLocation: "middle",
      nameGap: 26,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: { color: palette.muted, fontSize: 11, formatter: "{value}σ" },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    yAxis: {
      type: "value",
      min: -axisExtent,
      max: axisExtent,
      interval: 0.8,
      name: "Surface alignment (σ)",
      nameLocation: "middle",
      nameGap: 40,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: { color: palette.muted, fontSize: 11, formatter: "{value}σ" },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    series,
  };
}

export interface ChocoboRegimePoint {
  label: string;
  pct: number;
  method: "exact" | "mc";
  note: string;
  highlight?: "accent" | "positive" | "danger" | "muted";
}

/** Verified Rank 1 -> Rank 50 Pedigree-9 probabilities from docs/chocobo-racing-probability.tex. */
export const CHOCOBO_REGIMES: readonly ChocoboRegimePoint[] = [
  {
    label: "Flexible dump (any 4 maxed)",
    pct: 11.324144,
    method: "exact",
    note: "Exact Poissonized convolution (1 in 9)",
    highlight: "positive",
  },
  {
    label: "Community myth (continuous feeds)",
    pct: 6.16684,
    method: "exact",
    note: "Ignores +5/+10/+15 discrete chunk waste",
    highlight: "muted",
  },
  {
    label: "Offline prophet ceiling (≤250)",
    pct: 4.476,
    method: "mc",
    note: "Non-causal MC 95% Wilson CI [4.44%, 4.52%]",
    highlight: "muted",
  },
  {
    label: "Fixed dump (chunked feeds)",
    pct: 2.301513,
    method: "exact",
    note: "True any-grade odds (1 in 43)",
    highlight: "accent",
  },
  {
    label: "Online MDP optimum (≤250)",
    pct: 1.06574,
    method: "exact",
    note: "Slot-aware T(a, u) policy (10.4× feed-last)",
    highlight: "accent",
  },
  {
    label: "Best fixed deadline (D = 47)",
    pct: 0.885,
    method: "mc",
    note: "Ignores Acceleration budget (~20% lower)",
    highlight: "muted",
  },
  {
    label: "Online MDP exact 500×4 / 250",
    pct: 0.85921,
    method: "exact",
    note: "Exact 250 dump (12.9× feed-last)",
    highlight: "positive",
  },
  {
    label: "Grade 3 feed-last (Rank 50)",
    pct: 0.10239,
    method: "exact",
    note: "Waiting until Rank 50 (1 in 977)",
    highlight: "danger",
  },
];

/** Exact Appendix B optimal 1-indexed lock thresholds T(a, u) for a = 0..39. */
export const CHOCOBO_THRESHOLDS: Record<1 | 2 | 3 | 4, readonly number[]> = {
  4: [
    42, 42, 42, 42, 42, 42, 43, 43, 43, 43, 43, 43, 43, 43, 44, 44, 44, 44, 44,
    44, 44, 44, 45, 45, 45, 45, 45, 46, 46, 46, 46, 46, 47, 47, 48, 48, 48, 48,
    48, 50,
  ],
  3: [
    42, 43, 43, 43, 43, 43, 43, 43, 43, 44, 44, 44, 44, 44, 45, 45, 45, 45, 45,
    45, 45, 45, 46, 46, 46, 46, 46, 46, 46, 46, 47, 47, 48, 48, 48, 48, 48, 49,
    49, 50,
  ],
  2: [
    43, 44, 44, 44, 44, 44, 44, 44, 44, 45, 45, 45, 45, 45, 45, 45, 45, 46, 46,
    46, 46, 46, 46, 46, 46, 47, 47, 47, 47, 47, 48, 48, 48, 48, 48, 49, 49, 50,
    50, 50,
  ],
  1: [
    46, 46, 46, 46, 46, 46, 46, 46, 47, 47, 47, 47, 47, 47, 47, 47, 48, 48, 48,
    48, 48, 48, 48, 48, 49, 49, 49, 49, 49, 49, 49, 49, 50, 50, 50, 50, 50, 50,
    50, 50,
  ],
};

/**
 * Horizontal probability ladder contrasting community folklore, fixed-end exact
 * convolution odds, fixed-deadline heuristics, and slot-aware MDP optima.
 */
export function buildChocoboLadderOption(palette: ChartPalette): echarts.EChartsCoreOption {
  const ordered = CHOCOBO_REGIMES;
  const colorFor = (h?: ChocoboRegimePoint["highlight"]): string => {
    if (h === "accent") return palette.accent;
    if (h === "positive") return palette.positive;
    if (h === "danger") return palette.danger;
    return palette.muted;
  };

  return {
    animationDuration: 260,
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: palette.surface,
      borderColor: palette.gridLine,
      textStyle: { color: palette.ink, fontSize: 12 },
      formatter: (raw: unknown) => {
        const list = Array.isArray(raw) ? raw : [];
        const first = list[0] as { dataIndex?: number } | undefined;
        if (first?.dataIndex === undefined) {
          return "";
        }
        const item = ordered[first.dataIndex];
        if (!item) return "";
        const tag = item.method === "exact" ? "Exact" : "Monte Carlo";
        return [
          `<strong>${item.label}</strong>`,
          `Success probability: <strong>${item.pct.toFixed(item.method === "exact" ? 4 : 3)}%</strong> (${tag})`,
          `${item.note}`,
        ].join("<br/>");
      },
    },
    grid: { top: 14, right: 92, bottom: 42, left: 205 },
    xAxis: {
      type: "value",
      min: 0,
      max: 12.5,
      name: "Rank-1 success probability (%)",
      nameLocation: "middle",
      nameGap: 26,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: { color: palette.muted, fontSize: 11, formatter: "{value}%" },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: ordered.map((row) => row.label),
      axisLabel: { color: palette.ink, fontSize: 12 },
      axisLine: { lineStyle: { color: palette.gridLine } },
    },
    series: [
      {
        name: "Success probability",
        type: "bar",
        barWidth: 16,
        data: ordered.map((row) => ({
          value: row.pct,
          itemStyle: {
            color: colorFor(row.highlight),
            borderRadius: [0, 4, 4, 0],
            opacity: row.highlight === "muted" ? 0.72 : 0.95,
          },
        })),
        label: {
          show: true,
          position: "right",
          distance: 8,
          color: palette.ink,
          fontSize: 11,
          fontFamily: CHART_MONO_FONT,
          formatter: (raw: unknown) => {
            const param = raw as { dataIndex?: number };
            const item = ordered[param.dataIndex ?? 0];
            if (!item) return "";
            const suffix = item.method === "mc" ? " MC" : "";
            return `${item.pct.toFixed(item.pct < 1 ? 3 : 2)}%${suffix}`;
          },
        },
      },
    ],
  };
}

/**
 * Optimal lock threshold T(a, u) step curve across Acceleration count a = 0..39,
 * highlighting the fourth-lock slot-accrual boundary a <= 8r - 361.
 */
export function buildChocoboThresholdOption(
  palette: ChartPalette,
  unlockedTargets: 1 | 2 | 3 | 4,
  activeAccelCount: number,
): echarts.EChartsCoreOption {
  const clampedA = Math.max(0, Math.min(39, Math.round(activeAccelCount)));
  const thresholds = [...CHOCOBO_THRESHOLDS[unlockedTargets]];
  const activeRank = thresholds[clampedA] ?? 50;
  const xLabels = thresholds.map((_, a) => String(a));

  return {
    animationDuration: 220,
    tooltip: {
      trigger: "axis",
      backgroundColor: palette.surface,
      borderColor: palette.gridLine,
      textStyle: { color: palette.ink, fontSize: 12 },
      formatter: (raw: unknown) => {
        const list = Array.isArray(raw) ? raw : [];
        const first = list[0] as { dataIndex?: number } | undefined;
        if (first?.dataIndex === undefined) {
          return "";
        }
        const a = first.dataIndex;
        const rank = thresholds[a];
        if (rank === undefined) {
          return "";
        }
        const accelPts = 55 + 5 * a;
        const boundNote =
          unlockedTargets === 1 && a >= 32
            ? `<br/><span style='color:${palette.danger}'>Fourth-lock bound a ≤ 8r - 361 forces Rank 50</span>`
            : "";
        return [
          `<strong>Acceleration a = ${a} (${accelPts} pts)</strong>`,
          `Unlocked targets u = ${unlockedTargets}: lock windowed stat at <strong>Rank ≥ ${rank}</strong>`,
          boundNote,
        ].join("<br/>");
      },
    },
    grid: { top: 38, right: 20, bottom: 44, left: 56 },
    xAxis: {
      type: "category",
      data: xLabels,
      name: "Acceleration increments a (55 + 5a pts)",
      nameLocation: "middle",
      nameGap: 26,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        fontSize: 11,
        interval: 4,
        formatter: (val: string) => `a=${val}`,
      },
      axisLine: { lineStyle: { color: palette.gridLine } },
    },
    yAxis: {
      type: "value",
      min: 41,
      max: 50.5,
      interval: 1,
      name: "Lock threshold rank T(a, u)",
      nameLocation: "middle",
      nameGap: 38,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        fontSize: 11,
        formatter: (v: number) => (v <= 50 ? `R${v}` : ""),
      },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    series: [
      {
        name: "Optimal lock rank T(a, u)",
        type: "line",
        step: "end",
        symbol: "none",
        data: thresholds,
        lineStyle: { color: palette.accent, width: 2.5 },
        markArea:
          unlockedTargets === 1
            ? {
                silent: true,
                itemStyle: {
                  color: hexToRgba(palette.danger, palette.isDark ? 0.12 : 0.09),
                },
                label: {
                  show: true,
                  position: "insideBottomRight",
                  align: "right",
                  color: palette.danger,
                  fontSize: 11,
                  fontWeight: 600,
                  formatter: "a ≥ 32:\nRank 50 bound",
                },
                data: [[{ xAxis: "32", yAxis: 41 }, { xAxis: "39", yAxis: 50 }]],
              }
            : undefined,
        markPoint: {
          symbol: "circle",
          symbolSize: 11,
          itemStyle: {
            color: unlockedTargets === 1 && clampedA >= 32 ? palette.danger : palette.positive,
            borderColor: palette.surface,
            borderWidth: 2,
          },
          label: {
            show: true,
            position: activeRank >= 49 ? "bottom" : "top",
            align: clampedA >= 33 ? "right" : clampedA <= 4 ? "left" : "center",
            distance: 8,
            color: palette.ink,
            fontSize: 11,
            fontWeight: 600,
            fontFamily: CHART_MONO_FONT,
            formatter: `a=${clampedA} → R${activeRank}`,
          },
          data: [{ coord: [String(clampedA), activeRank] }],
        },
      },
    ],
  };
}

export interface ExpanseScalingRun {
  processes: number;
  totalMs: number;
  computeMs: number;
  allreduceWaitMs: number;
  commSharePct: number;
  steadyStepMs: number;
  steadySpeedup: number;
  wallSpeedup: number;
}

/** Verified SDSC Expanse strong-scaling timings from distributed-systems/final_project/results.txt. */
export const EXPANSE_SCALING_RUNS: readonly ExpanseScalingRun[] = [
  {
    processes: 1,
    totalMs: 401.353,
    computeMs: 401.326,
    allreduceWaitMs: 0.027,
    commSharePct: 0.01,
    steadyStepMs: 7.973,
    steadySpeedup: 1.0,
    wallSpeedup: 1.0,
  },
  {
    processes: 2,
    totalMs: 200.426,
    computeMs: 183.007,
    allreduceWaitMs: 17.42,
    commSharePct: 8.69,
    steadyStepMs: 3.958,
    steadySpeedup: 2.01,
    wallSpeedup: 2.0,
  },
  {
    processes: 4,
    totalMs: 102.046,
    computeMs: 91.257,
    allreduceWaitMs: 10.79,
    commSharePct: 10.57,
    steadyStepMs: 1.98,
    steadySpeedup: 4.03,
    wallSpeedup: 3.93,
  },
  {
    processes: 8,
    totalMs: 61.46,
    computeMs: 46.291,
    allreduceWaitMs: 15.169,
    commSharePct: 24.68,
    steadyStepMs: 0.998,
    steadySpeedup: 7.99,
    wallSpeedup: 6.53,
  },
];

/**
 * SDSC Expanse MPI Distributed SGD strong-scaling chart:
 * - "speedup": Ideal linear vs 7.99x steady compute vs 6.53x wall speedup.
 * - "breakdown": Stacked compute vs allreduce/barrier-wait runtime (ms).
 */
export function buildSystemsScalingOption(
  palette: ChartPalette,
  view: "speedup" | "breakdown",
): echarts.EChartsCoreOption {
  const labels = EXPANSE_SCALING_RUNS.map((r) => `P = ${r.processes}`);

  if (view === "speedup") {
    return {
      animationDuration: 260,
      tooltip: {
        trigger: "axis",
        backgroundColor: palette.surface,
        borderColor: palette.gridLine,
        textStyle: { color: palette.ink, fontSize: 12 },
      },
      legend: {
        top: 2,
        left: 0,
        textStyle: { color: palette.muted, fontSize: 12 },
      },
      grid: { top: 44, right: 24, bottom: 38, left: 56 },
      xAxis: {
        type: "category",
        data: labels,
        axisLabel: { color: palette.ink, fontSize: 12, fontWeight: 600 },
        axisLine: { lineStyle: { color: palette.gridLine } },
      },
      yAxis: {
        type: "value",
        min: 0,
        max: 9,
        interval: 2,
        name: "Speedup vs P = 1",
        nameLocation: "middle",
        nameGap: 36,
        nameTextStyle: { color: palette.muted, fontSize: 11 },
        axisLabel: { color: palette.muted, fontSize: 11, formatter: "{value}x" },
        splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
      },
      series: [
        {
          name: "Ideal linear",
          type: "line",
          symbol: "none",
          data: EXPANSE_SCALING_RUNS.map((r) => r.processes),
          lineStyle: { color: palette.muted, width: 1.5, type: "dashed" },
        },
        {
          name: "Steady compute speedup",
          type: "line",
          symbolSize: 8,
          data: EXPANSE_SCALING_RUNS.map((r) => r.steadySpeedup),
          itemStyle: { color: palette.positive },
          lineStyle: { color: palette.positive, width: 2.5 },
          label: {
            show: true,
            position: "top",
            distance: 6,
            color: palette.positive,
            fontSize: 11,
            fontWeight: 600,
            fontFamily: CHART_MONO_FONT,
            formatter: "{c}x",
          },
        },
        {
          name: "Total wall speedup",
          type: "line",
          symbolSize: 8,
          data: EXPANSE_SCALING_RUNS.map((r, idx) =>
            idx === 0
              ? { value: r.wallSpeedup, label: { position: "right", distance: 8 } }
              : r.wallSpeedup,
          ),
          itemStyle: { color: palette.accent },
          lineStyle: { color: palette.accent, width: 2.5 },
          label: {
            show: true,
            position: "bottom",
            distance: 6,
            color: palette.accent,
            fontSize: 11,
            fontWeight: 600,
            fontFamily: CHART_MONO_FONT,
            formatter: "{c}x",
          },
        },
      ],
    };
  }

  return {
    animationDuration: 260,
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: palette.surface,
      borderColor: palette.gridLine,
      textStyle: { color: palette.ink, fontSize: 12 },
      formatter: (raw: unknown) => {
        const list = Array.isArray(raw) ? raw : [];
        const first = list[0] as { dataIndex?: number } | undefined;
        if (first?.dataIndex === undefined) {
          return "";
        }
        const run = EXPANSE_SCALING_RUNS[first.dataIndex];
        if (!run) return "";
        return [
          `<strong>P = ${run.processes} processes (SDSC Expanse)</strong>`,
          `Compute: <strong>${run.computeMs.toFixed(1)} ms</strong>`,
          `Allreduce + barrier wait: <strong>${run.allreduceWaitMs.toFixed(2)} ms (${run.commSharePct.toFixed(2)}%)</strong>`,
          `Steady step: <strong>${run.steadyStepMs.toFixed(3)} ms/iter</strong>`,
        ].join("<br/>");
      },
    },
    legend: {
      top: 2,
      left: 0,
      textStyle: { color: palette.muted, fontSize: 12 },
    },
    grid: { top: 52, right: 24, bottom: 38, left: 60 },
    xAxis: {
      type: "category",
      data: labels,
      axisLabel: { color: palette.ink, fontSize: 12, fontWeight: 600 },
      axisLine: { lineStyle: { color: palette.gridLine } },
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 450,
      name: "Total runtime (ms)",
      nameLocation: "middle",
      nameGap: 42,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: { color: palette.muted, fontSize: 11 },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    series: [
      {
        name: "Compute (ms)",
        type: "bar",
        stack: "total",
        barWidth: 38,
        itemStyle: { color: palette.accent },
        data: EXPANSE_SCALING_RUNS.map((r) => Number(r.computeMs.toFixed(1))),
      },
      {
        name: "Allreduce & barrier wait (ms)",
        type: "bar",
        stack: "total",
        barWidth: 38,
        itemStyle: { color: palette.danger, borderRadius: [4, 4, 0, 0] },
        data: EXPANSE_SCALING_RUNS.map((r) => Number(r.allreduceWaitMs.toFixed(2))),
        label: {
          show: true,
          position: "top",
          distance: 6,
          lineHeight: 14,
          color: palette.ink,
          fontSize: 11,
          fontWeight: 600,
          fontFamily: CHART_MONO_FONT,
          formatter: (raw: unknown) => {
            const param = raw as { dataIndex?: number };
            const run = EXPANSE_SCALING_RUNS[param.dataIndex ?? 0];
            if (!run) return "";
            return `${run.totalMs.toFixed(0)} ms\n(${run.commSharePct.toFixed(1)}% wait)`;
          },
        },
      },
    ],
  };
}

/** Horizontal gap in gold units between an upper 95% t CI cap and its right-hand value label. */
const APOTHECARY_GOLD_LABEL_CLEARANCE = 11000;

/**
 * Build interactive ECharts options for the rey-and-finn-apothecary 4-season
 * online preference discovery benchmark across four panelist inspection views.
 */
export function buildApothecaryRaceOption(
  palette: ChartPalette,
  view: ApothecaryMetricView,
  data: ApothecaryShowcase,
  compact = false,
): echarts.EChartsCoreOption {
  const policies = data.policies;
  const categories = policies.map((policy) => policy.name);

  if (view === "trajectory") {
    const weeks = Array.from({ length: 16 }, (_, idx) => `W${idx + 1}`);
    const trackedIds: ReadonlyArray<{ id: string; color: string; type: "solid" | "dashed" }> = [
      { id: "classical_glm_ts", color: palette.positive, type: "solid" },
      { id: "neural_plastic", color: palette.accent, type: "solid" },
      { id: "neural_naive", color: palette.danger, type: "dashed" },
      { id: "analytics_heuristic", color: palette.muted, type: "dashed" },
    ];
    const byId = new Map(policies.map((p) => [p.id, p]));
    const lineSeries = trackedIds
      .map((spec) => {
        const policy = byId.get(spec.id);
        if (!policy) {
          return null;
        }
        return {
          name: policy.name,
          type: "line" as const,
          smooth: false,
          symbolSize: compact ? 5 : 6,
          lineStyle: { width: spec.type === "solid" ? 2.5 : 2, type: spec.type, color: spec.color },
          itemStyle: { color: spec.color },
          data: policy.weeklyL1,
          markLine:
            spec.id === "classical_glm_ts"
              ? {
                  silent: true,
                  symbol: "none",
                  lineStyle: { color: palette.gridLine, type: "dashed", width: 1.2 },
                  label: { color: palette.muted, fontSize: 11, fontFamily: CHART_MONO_FONT },
                  data: [
                    { xAxis: "W5", label: { formatter: "S2 shift" } },
                    { xAxis: "W9", label: { formatter: "S3 shift" } },
                    { xAxis: "W13", label: { formatter: "S4 shift" } },
                  ],
                }
              : undefined,
        };
      })
      .filter((entry) => entry !== null);

    return {
      animationDuration: 240,
      tooltip: {
        trigger: "axis",
        backgroundColor: palette.surface,
        borderColor: palette.gridLine,
        textStyle: { color: palette.ink, fontSize: 12 },
      },
      legend: {
        top: 4,
        left: 0,
        textStyle: { color: palette.muted, fontSize: 12 },
      },
      grid: { top: compact ? 46 : 56, right: 20, bottom: 36, left: 56 },
      xAxis: {
        type: "category",
        data: weeks,
        axisLine: { lineStyle: { color: palette.gridLine } },
        axisLabel: { color: palette.muted, fontSize: 11, fontFamily: CHART_MONO_FONT },
      },
      yAxis: {
        type: "value",
        min: 20,
        max: 80,
        name: "Weekly mean L1 error (ml, lower is better)",
        nameLocation: "middle",
        nameGap: 38,
        nameTextStyle: { color: palette.muted, fontSize: 11 },
        axisLabel: { color: palette.muted, fontSize: 11 },
        splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
      },
      series: lineSeries,
    };
  }

  if (view === "l1") {
    return {
      animationDuration: 240,
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: palette.surface,
        borderColor: palette.gridLine,
        textStyle: { color: palette.ink, fontSize: 12 },
      },
      legend: {
        top: 4,
        left: 0,
        data: ["Purist L1 (ml)", "Flexible L1 (ml)"],
        textStyle: { color: palette.muted, fontSize: 12 },
      },
      grid: { top: compact ? 42 : 52, right: 28, bottom: 36, left: 174 },
      xAxis: {
        type: "value",
        min: 0,
        max: 70,
        name: "Mean L1 recipe distance (ml, lower is better)",
        nameLocation: "middle",
        nameGap: 24,
        nameTextStyle: { color: palette.muted, fontSize: 11 },
        axisLabel: { color: palette.muted, fontSize: 11 },
        splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
      },
      yAxis: {
        type: "category",
        inverse: true,
        data: categories,
        axisLine: { lineStyle: { color: palette.gridLine } },
        axisTick: { show: false },
        axisLabel: { color: palette.ink, fontSize: 12, fontWeight: 500 },
      },
      series: [
        {
          name: "Purist L1 (ml)",
          type: "bar",
          barGap: "18%",
          barWidth: compact ? 9 : 12,
          itemStyle: { color: palette.warning, borderRadius: [0, 3, 3, 0] },
          data: policies.map((p) => p.puristL1),
        },
        {
          name: "Flexible L1 (ml)",
          type: "bar",
          barWidth: compact ? 9 : 12,
          itemStyle: { color: palette.accent, borderRadius: [0, 3, 3, 0] },
          data: policies.map((p) => p.flexL1),
        },
      ],
    };
  }

  if (view === "discovery") {
    return {
      animationDuration: 240,
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: palette.surface,
        borderColor: palette.gridLine,
        textStyle: { color: palette.ink, fontSize: 12 },
        formatter: (rawParams: unknown) => {
          const list = Array.isArray(rawParams) ? rawParams : [];
          const first = list[0] as { dataIndex?: number } | undefined;
          const policy = first?.dataIndex !== undefined ? policies[first.dataIndex] : undefined;
          if (!policy) {
            return "";
          }
          return [
            `<strong>${policy.name}</strong>`,
            `<div style="margin:4px 0;color:${palette.muted}">${policy.shortMeaning}</div>`,
            `Seasonal Discovery: <strong>${policy.discoveryPct.toFixed(1)}%</strong>`,
            `Mean Time to Discovery: <strong>${policy.ttdTicks} ticks</strong>`,
            `GMROI: <strong>${policy.gmroi.toFixed(2)}x</strong>`,
          ].join("<br/>");
        },
      },
      grid: { top: 20, right: 112, bottom: 36, left: 174 },
      xAxis: {
        type: "value",
        min: 0,
        max: 115,
        name: "Seasonal class targets discovered within 20 ml L1 (%)",
        nameLocation: "middle",
        nameGap: 24,
        nameTextStyle: { color: palette.muted, fontSize: 11 },
        axisLabel: {
          color: palette.muted,
          fontSize: 11,
          formatter: (val: number) => (val <= 100 ? `${val}%` : ""),
        },
        splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
      },
      yAxis: {
        type: "category",
        inverse: true,
        data: categories,
        axisLine: { lineStyle: { color: palette.gridLine } },
        axisTick: { show: false },
        axisLabel: { color: palette.ink, fontSize: 12, fontWeight: 500 },
      },
      series: [
        {
          name: "Discovery %",
          type: "bar",
          barWidth: compact ? 14 : 18,
          data: policies.map((p) => ({
            value: p.discoveryPct,
            itemStyle: {
              color:
                p.id === "neural_plastic"
                  ? palette.positive
                  : p.id === "classical_glm_ts"
                    ? palette.accent
                    : p.id === "seasonal_oracle"
                      ? hexToRgba(palette.muted, 0.55)
                      : palette.muted,
              borderRadius: [0, 4, 4, 0],
            },
          })),
          label: {
            show: true,
            position: "right",
            distance: 8,
            color: palette.ink,
            fontSize: 11,
            fontWeight: 600,
            fontFamily: CHART_MONO_FONT,
            formatter: (raw: unknown) => {
              const param = raw as { dataIndex?: number };
              const policy = policies[param.dataIndex ?? 0];
              if (!policy) {
                return "";
              }
              return `${policy.discoveryPct.toFixed(1)}% (${policy.ttdTicks}t)`;
            },
          },
        },
      ],
    };
  }

  // Default view === "gold": horizontal ending gold bars + 95% t CI whiskers + clear labels.
  const errorBars: Array<[number, number, number]> = [];
  const valueLabels: Array<[number, number, number, string]> = [];

  policies.forEach((policy, index) => {
    const upper = Math.max(policy.endingGold, policy.endingGoldCiHigh);
    errorBars.push([index, policy.endingGoldCiLow, policy.endingGoldCiHigh]);
    valueLabels.push([
      computeClearLabelCoord(policy.endingGold, policy.endingGoldCiHigh, APOTHECARY_GOLD_LABEL_CLEARANCE),
      index,
      upper,
      `${Math.round(policy.endingGold / 1000)}k g`,
    ]);
  });

  return {
    animationDuration: 260,
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: palette.surface,
      borderColor: palette.gridLine,
      textStyle: { color: palette.ink, fontSize: 12 },
      formatter: (rawParams: unknown) => {
        const list = Array.isArray(rawParams) ? rawParams : [];
        const first = list[0] as { dataIndex?: number } | undefined;
        const policy = first?.dataIndex !== undefined ? policies[first.dataIndex] : undefined;
        if (!policy) {
          return "";
        }
        return [
          `<strong>${policy.name}</strong>`,
          `<div style="margin:4px 0;color:${palette.muted}">${policy.shortMeaning}</div>`,
          `Ending Gold (5 seeds): <strong>${policy.endingGold.toLocaleString()}g</strong> [${policy.endingGoldCiLow.toLocaleString()}g, ${policy.endingGoldCiHigh.toLocaleString()}g]`,
          `Mean L1: <strong>${policy.meanL1.toFixed(1)} ml</strong> · GMROI: <strong>${policy.gmroi.toFixed(2)}x</strong>`,
          `GAAP Invariants: <strong>${policy.invariantsPct}%</strong>`,
        ].join("<br/>");
      },
    },
    grid: { top: 20, right: 72, bottom: 36, left: 174 },
    xAxis: {
      type: "value",
      min: 0,
      max: 500000,
      interval: 100000,
      name: "Ending gold across 4 seasons (5 seeds, 95% t CI)",
      nameLocation: "middle",
      nameGap: 24,
      nameTextStyle: { color: palette.muted, fontSize: 11 },
      axisLabel: {
        color: palette.muted,
        fontSize: 11,
        formatter: (val: number) => (val <= 450000 ? `${Math.round(val / 1000)}k` : ""),
      },
      splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: categories,
      axisLine: { lineStyle: { color: palette.gridLine } },
      axisTick: { show: false },
      axisLabel: { color: palette.ink, fontSize: 12, fontWeight: 500 },
    },
    series: [
      {
        name: "Ending Gold",
        type: "bar",
        barWidth: compact ? 14 : 18,
        data: policies.map((p) => ({
          value: p.endingGold,
          itemStyle: {
            color:
              p.id === "classical_glm_ts"
                ? palette.positive
                : p.id === "neural_plastic"
                  ? palette.accent
                  : p.id === "neural_naive"
                    ? palette.danger
                    : p.id === "seasonal_oracle"
                      ? hexToRgba(palette.muted, 0.55)
                      : palette.muted,
            borderRadius: [0, 4, 4, 0],
          },
        })),
        label: { show: false },
      },
      {
        name: "95% t CI",
        type: "custom",
        silent: true,
        z: 5,
        renderItem: (_params: unknown, api: CustomRenderApi) => {
          const idx = Number(api.value(0));
          const low = Number(api.value(1));
          const high = Number(api.value(2));
          const leftPt = api.coord([low, idx]);
          const rightPt = api.coord([high, idx]);
          const y = leftPt[1];
          const cap = 4;

          return {
            type: "group",
            children: [
              {
                type: "line",
                shape: { x1: leftPt[0], y1: y, x2: rightPt[0], y2: y },
                style: { stroke: palette.surface, lineWidth: 3.5 },
              },
              {
                type: "line",
                shape: { x1: leftPt[0], y1: y, x2: rightPt[0], y2: y },
                style: { stroke: palette.ink, lineWidth: 1.5 },
              },
              {
                type: "line",
                shape: { x1: leftPt[0], y1: y - cap, x2: leftPt[0], y2: y + cap },
                style: { stroke: palette.ink, lineWidth: 1.5 },
              },
              {
                type: "line",
                shape: { x1: rightPt[0], y1: y - cap, x2: rightPt[0], y2: y + cap },
                style: { stroke: palette.ink, lineWidth: 1.5 },
              },
            ],
          };
        },
        data: errorBars,
      },
      {
        name: "Value Labels",
        type: "custom",
        silent: true,
        z: 6,
        renderItem: (_params: unknown, api: CustomRenderApi) => {
          const labelX = Number(api.value(0));
          const idx = Number(api.value(1));
          const text = String(api.value(3));
          const pt = api.coord([labelX, idx]);

          return {
            type: "text",
            style: {
              text,
              x: pt[0],
              y: pt[1],
              fill: palette.ink,
              font: "600 11px 'Geist Mono', ui-monospace, monospace",
              textAlign: "left",
              textVerticalAlign: "middle",
            },
          };
        },
        data: valueLabels,
      },
    ],
  };
}
