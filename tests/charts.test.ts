import { describe, expect, it } from "vitest";
import { CLASSIFIER_DATA } from "@/domains/classifier/model";
import { FLEET_DATA } from "@/domains/fleet/model";
import { PATCH_EVAL_DATA } from "@/domains/patch-eval/model";
import {
  CHOCOBO_REGIMES,
  CHOCOBO_THRESHOLDS,
  DARK_PALETTE,
  EXPANSE_SCALING_RUNS,
  LIGHT_PALETTE,
  barCenterOffsetPx,
  buildChocoboLadderOption,
  buildChocoboThresholdOption,
  buildClassifierBenchmarkOption,
  buildClassifierCalibrationOption,
  buildFleetBudgetOption,
  buildFleetClusterOption,
  buildFleetDumbbellOption,
  buildPatchEvalDiffOption,
  buildSystemsScalingOption,
  buildTagmemeClusterOption,
  computeClearLabelCoord,
  formatSignedDelta,
  hexToRgba,
} from "@/lib/charts";
import { TAGMEME_DATA, analyzeDraftAgainstProfile } from "@/domains/tagmeme/analyzer";

interface CustomSeriesLike {
  name?: string;
  type?: string;
  data?: unknown[];
  label?: { show?: boolean; position?: string; color?: string };
}

describe("chart label and error-bar non-overlap invariants", () => {
  it("places every classifier benchmark label strictly beyond both bar end and upper 95% CI whisker", () => {
    for (const palette of [LIGHT_PALETTE, DARK_PALETTE]) {
      const option = buildClassifierBenchmarkOption(palette, CLASSIFIER_DATA);
      const series = (option.series ?? []) as CustomSeriesLike[];

      // Bars themselves must not draw colliding default labels over CI whiskers.
      const barSeries = series.filter((item) => item.type === "bar");
      expect(barSeries.length).toBe(2);
      for (const bar of barSeries) {
        expect(bar.label?.show).toBe(false);
      }

      // Custom CI + label series must anchor every text label strictly past max(value, ciHigh).
      const labelSeries = series.find((item) => item.name === "Value Labels");
      expect(labelSeries).toBeDefined();
      const labelRows = (labelSeries?.data ?? []) as Array<[number, number, number, string, number]>;
      expect(labelRows.length).toBe(CLASSIFIER_DATA.models.length * 2);

      const xAxis = option.xAxis as { max?: number };
      expect(xAxis.max).toBeGreaterThanOrEqual(1.03);

      for (const [labelX, , upperBound] of labelRows) {
        expect(labelX).toBeGreaterThan(upperBound);
        expect(labelX).toBeLessThan(xAxis.max!);
      }

      // Legend should not show a misleading colored swatch for the custom whisker series.
      const legend = option.legend as { data?: string[] };
      expect(legend.data).toHaveLength(2);

      // Bars must declare series-level colors so legend swatches match the bars (never default ECharts green).
      for (const bar of barSeries) {
        const itemStyle = (bar as { itemStyle?: { color?: string } }).itemStyle;
        expect(itemStyle?.color).toBeTruthy();
      }

      // Vertical bar whiskers must use exact pixel center offsets derived from barWidth and barGap (not bandWidth %).
      expect(barCenterOffsetPx(28, 0.18, 0)).toBeCloseTo(-16.52, 2);
      expect(barCenterOffsetPx(28, 0.18, 1)).toBeCloseTo(16.52, 2);

      // Left y-axis margin and top grid padding must prevent clipped axis names or legend collisions.
      const grid = option.grid as { top?: number; left?: number };
      expect(grid.top).toBeGreaterThanOrEqual(52);
      expect(grid.left).toBeGreaterThanOrEqual(58);
    }
  });

  it("places every fleet budget label strictly above both bar top and upper 95% Wilson CI cap", () => {
    for (const palette of [LIGHT_PALETTE, DARK_PALETTE]) {
      const option = buildFleetBudgetOption(palette, 1.0, FLEET_DATA);
      const series = (option.series ?? []) as CustomSeriesLike[];

      const barSeries = series.filter((item) => item.type === "bar");
      expect(barSeries.length).toBe(2);
      for (const bar of barSeries) {
        expect(bar.label?.show).toBe(false);
      }

      const labelSeries = series.find((item) => item.name === "Value Labels");
      expect(labelSeries).toBeDefined();
      const labelRows = (labelSeries?.data ?? []) as Array<[number, number, number, string, number]>;
      expect(labelRows.length).toBe(FLEET_DATA.budgets.length * 2);

      const yAxis = option.yAxis as { max?: number };
      expect(yAxis.max).toBeGreaterThanOrEqual(50);

      for (const [, labelY, upperBound] of labelRows) {
        expect(labelY).toBeGreaterThan(upperBound);
        expect(labelY).toBeLessThan(yAxis.max!);
      }

      const legend = option.legend as { data?: string[] };
      expect(legend.data).toHaveLength(2);

      // Bars must declare series-level colors so legend swatches match the bars (never default ECharts green).
      for (const bar of barSeries) {
        const itemStyle = (bar as { itemStyle?: { color?: string } }).itemStyle;
        expect(itemStyle?.color).toBeTruthy();
      }

      // Vertical bar whiskers must use exact pixel center offsets derived from barWidth and barGap (not bandWidth %).
      expect(barCenterOffsetPx(28, 0.18, 0)).toBeCloseTo(-16.52, 2);
      expect(barCenterOffsetPx(28, 0.18, 1)).toBeCloseTo(16.52, 2);

      // Left y-axis margin and top grid padding must prevent clipped axis names or legend collisions.
      const grid = option.grid as { top?: number; left?: number };
      expect(grid.top).toBeGreaterThanOrEqual(52);
      expect(grid.left).toBeGreaterThanOrEqual(58);
    }
  });

  it("places every patch-eval paired bootstrap label strictly beyond all whiskers and zero line with clean axis ticks", () => {
    for (const palette of [LIGHT_PALETTE, DARK_PALETTE]) {
      for (const split of ["grouped", "repo", "agent", "check68"] as const) {
        const option = buildPatchEvalDiffOption(palette, split, PATCH_EVAL_DATA);
        const series = (option.series ?? []) as Array<
          CustomSeriesLike & {
            markLine?: {
              data?: Array<{
                xAxis?: number;
                label?: { position?: string };
              }>;
            };
          }
        >;

        // Vertical reference lines must place labels at the TOP edge (away from x-axis ticks):
        // when yAxis.inverse is true, ECharts maps top -> "start"; otherwise top -> "end".
        const grid = option.grid as { top?: number };
        const yAxis = option.yAxis as { inverse?: boolean };
        const expectedTopPosition = yAxis.inverse ? "start" : "end";
        expect(grid.top).toBeGreaterThanOrEqual(36);
        for (const item of series) {
          for (const line of item.markLine?.data ?? []) {
            if (line.xAxis !== undefined) {
              expect(line.label?.position).toBe(expectedTopPosition);
            }
          }
        }

        // Signed x-axis ticks must align cleanly on zero (min and max multiples of interval).
        const xAxis = option.xAxis as { min?: number; max?: number; interval?: number };
        expect(xAxis.interval).toBeGreaterThan(0);
        expect(Math.abs(Math.round(xAxis.min! / xAxis.interval!) * xAxis.interval! - xAxis.min!)).toBeLessThan(1e-9);
        expect(Math.abs(Math.round(xAxis.max! / xAxis.interval!) * xAxis.interval! - xAxis.max!)).toBeLessThan(1e-9);

        // Every value label must sit in a clear column strictly past every CI whisker and away from x=0.
        const intervalSeries = series.find((item) => item.name === "Paired 95% CI");
        const intervalRows = (intervalSeries?.data ?? []) as Array<[number, number, number, number]>;
        const maxCiHigh = Math.max(...intervalRows.map((row) => Math.max(row[2], row[3])));

        const labelSeries = series.find((item) => item.name === "Value Labels");
        expect(labelSeries).toBeDefined();
        const labelRows = (labelSeries?.data ?? []) as Array<[number, number, number, number]>;
        expect(labelRows.length).toBe(4);
        for (const [labelX, , upperBound] of labelRows) {
          expect(labelX).toBeGreaterThan(maxCiHigh + 0.01);
          expect(labelX).toBeGreaterThan(upperBound);
          expect(Math.abs(labelX)).toBeGreaterThan(0.05);
          expect(labelX).toBeLessThan(xAxis.max!);
        }
      }
    }
  });

  it("builds a 23-model fleet cluster scatter with pre-attentive focus, parity diagonal, and direct hero labels", () => {
    for (const palette of [LIGHT_PALETTE, DARK_PALETTE]) {
      const option = buildFleetClusterOption(palette, 1.0, FLEET_DATA);
      const series = (option.series ?? []) as CustomSeriesLike[];
      const scatterSeries = series.filter((item) => item.type === "scatter");
      expect(scatterSeries).toHaveLength(3);

      const totalPoints = scatterSeries.reduce(
        (acc, item) => acc + (item.data?.length ?? 0),
        0,
      );
      expect(totalPoints).toBe(23);

      const parityLine = series.find((item) => item.name === "Parity (ECOD = Sum)");
      expect(parityLine).toBeDefined();

      // Direct callout labels for standout hero models must be rendered on-chart without hovering.
      const heroLabels = series.find((item) => item.name === "Hero Model Labels");
      expect(heroLabels).toBeDefined();
      expect((heroLabels?.data ?? []).length).toBeGreaterThanOrEqual(4);
    }
  });

  it("builds a connected dumbbell lift plot for top drive models with aligned +pp labels clear of all dots", () => {
    for (const palette of [LIGHT_PALETTE, DARK_PALETTE]) {
      const option = buildFleetDumbbellOption(palette, 1.0, FLEET_DATA);
      const series = (option.series ?? []) as CustomSeriesLike[];

      // Dumbbell chart replaces heavy grouped bars with connectors + scatter dots + aligned lift labels.
      expect(series.filter((item) => item.type === "bar")).toHaveLength(0);
      expect(series.some((item) => item.name === "Lift Connectors")).toBe(true);
      expect(series.some((item) => item.name === "SMART Counter Sum")).toBe(true);
      expect(series.some((item) => item.name === "ECOD")).toBe(true);

      const liftLabels = series.find((item) => item.name === "Lift Labels");
      expect(liftLabels).toBeDefined();
      const rows = (liftLabels?.data ?? []) as Array<[number, number, number, number]>;
      expect(rows.length).toBe(8);
      const xAxis = option.xAxis as { max?: number };
      for (const [labelX, , maxDotX] of rows) {
        expect(labelX).toBeGreaterThan(maxDotX + 4);
        expect(labelX).toBeLessThan(xAxis.max!);
      }
    }
  });

  it("builds a held-out calibration reliability curve with top-placed threshold marker and low ECE", () => {
    expect(CLASSIFIER_DATA.calibration.ece).toBeLessThan(0.02);
    expect(CLASSIFIER_DATA.calibration.bins.length).toBe(10);

    for (const palette of [LIGHT_PALETTE, DARK_PALETTE]) {
      const option = buildClassifierCalibrationOption(palette, CLASSIFIER_DATA);
      const series = (option.series ?? []) as Array<
        CustomSeriesLike & {
          markLine?: { data?: Array<{ xAxis?: number; label?: { position?: string } }> };
        }
      >;
      const grid = option.grid as { top?: number };
      expect(grid.top).toBeGreaterThanOrEqual(42);
      expect(series.some((item) => item.name === "Perfect calibration (y = x)")).toBe(true);
      expect(series.some((item) => item.name === "Served ONNX bundle")).toBe(true);

      const thresholdLines = series.flatMap((item) => item.markLine?.data ?? []).filter((l) => l.xAxis !== undefined);
      expect(thresholdLines).toHaveLength(1);
      expect(thresholdLines[0]?.label?.position).toBe("end");
    }
  });

  it("places tagmeme surface-only edit strictly in the upper-left trap with direct quadrant titles and ghost reference", () => {
    const contrast = TAGMEME_DATA.presets.find((item) => item.id === "contrast")!;
    const surfaceOnly = TAGMEME_DATA.presets.find((item) => item.id === "surface-only")!;
    const current = analyzeDraftAgainstProfile(surfaceOnly.text, TAGMEME_DATA, contrast.text);
    const prior = analyzeDraftAgainstProfile(contrast.text, TAGMEME_DATA);

    expect(TAGMEME_DATA.silhouetteScore2D).toBeGreaterThan(0.75);
    expect(current.structuralAlignmentZ).toBeLessThan(0);
    expect(current.surfaceAlignmentZ).toBeGreaterThan(0.5);
    expect(prior.structuralAlignmentZ).toBeLessThan(0);
    expect(prior.surfaceAlignmentZ).toBeLessThan(0);

    for (const palette of [LIGHT_PALETTE, DARK_PALETTE]) {
      const option = buildTagmemeClusterOption(palette, TAGMEME_DATA, current, prior);
      const series = (option.series ?? []) as Array<
        CustomSeriesLike & { markArea?: { data?: unknown[] } }
      >;
      expect(series.some((item) => item.name === "Target corpus (5)")).toBe(true);
      expect(series.some((item) => item.name === "Contrast corpus (5)")).toBe(true);
      expect(series.some((item) => item.name === "Active draft")).toBe(true);
      expect(series.some((item) => item.name === "Revision trajectory")).toBe(true);

      const guides = series.find((item) => item.name === "Quadrant Guides");
      expect((guides?.markArea?.data ?? []).length).toBeGreaterThanOrEqual(3);
    }
  });

  it("computes clear label anchor strictly above max(value, ciHigh) and preserves explicit signs", () => {
    expect(computeClearLabelCoord(0.955, 0.973, 0.008)).toBeCloseTo(0.981, 5);
    expect(computeClearLabelCoord(0.901, null, 0.008)).toBeCloseTo(0.909, 5);
    expect(computeClearLabelCoord(40.3, 42.0, 2.2)).toBeCloseTo(44.2, 5);
    expect(formatSignedDelta(0.034)).toBe("+0.034");
    expect(formatSignedDelta(-0.043)).toBe("-0.043");
    expect(formatSignedDelta(0)).toBe("+0.000");
  });

  it("renders Chocobo probability ladder and T(a, u) threshold surface with the fourth-lock boundary", () => {
    for (const palette of [LIGHT_PALETTE, DARK_PALETTE]) {
      const ladder = buildChocoboLadderOption(palette);
      const ladderSeries = (ladder.series ?? []) as Array<{ name?: string; data?: unknown[] }>;
      expect(ladderSeries.some((s) => (s.data?.length ?? 0) >= 6)).toBe(true);

      const threshold = buildChocoboThresholdOption(palette, 1, 34);
      const thresholdSeries = (threshold.series ?? []) as Array<{
        name?: string;
        data?: Array<number | [number, number]>;
        markArea?: { data?: unknown[] };
      }>;
      const policyLine = thresholdSeries.find((s) => s.name === "Optimal lock rank T(a, u)");
      expect(policyLine?.data).toHaveLength(40);
      expect(policyLine?.data?.[32]).toBe(50);
      expect(policyLine?.data?.[34]).toBe(50);
      expect(policyLine?.data?.[31]).toBe(49);
    }
  });

  it("renders SDSC Expanse strong-scaling speedup and barrier-skew breakdown cleanly", () => {
    for (const palette of [LIGHT_PALETTE, DARK_PALETTE]) {
      const speedup = buildSystemsScalingOption(palette, "speedup");
      const speedupSeries = (speedup.series ?? []) as Array<{ name?: string; data?: number[] }>;
      const steady = speedupSeries.find((s) => s.name === "Steady compute speedup");
      const wall = speedupSeries.find((s) => s.name === "Total wall speedup");
      expect(steady?.data?.[3]).toBeCloseTo(7.99, 2);
      expect(wall?.data?.[3]).toBeCloseTo(6.53, 2);

      const breakdown = buildSystemsScalingOption(palette, "breakdown");
      const breakdownSeries = (breakdown.series ?? []) as Array<{ name?: string; data?: number[] }>;
      expect(breakdownSeries.some((s) => s.name === "Compute (ms)")).toBe(true);
      expect(breakdownSeries.some((s) => s.name === "Allreduce & barrier wait (ms)")).toBe(true);
    }
  });

  it("prevents right-edge clipping in Chocobo threshold chart and bar overlap in compact Classifier deck chart", () => {
    for (const palette of [LIGHT_PALETTE, DARK_PALETTE]) {
      const thresholdEdge = buildChocoboThresholdOption(palette, 1, 39);
      const series = (thresholdEdge.series ?? []) as Array<{
        markArea?: { label?: { position?: string } };
        markPoint?: { label?: { align?: string } };
      }>;
      expect(series[0]?.markArea?.label?.position).toBe("insideBottomRight");
      expect(series[0]?.markPoint?.label?.align).toBe("right");

      const compactClassifier = buildClassifierBenchmarkOption(palette, CLASSIFIER_DATA, true);
      const bars = ((compactClassifier.series ?? []) as Array<{ type?: string; barWidth?: number }>).filter(
        (item) => item.type === "bar",
      );
      expect(bars.length).toBe(2);
      for (const bar of bars) {
        expect(bar.barWidth).toBeLessThanOrEqual(12);
      }
    }
  });

  it("validates hexToRgba, Chocobo threshold monotonicity/alignment, Systems scaling arithmetic, and Fleet/Tagmeme bounds across all modes", () => {
    expect(hexToRgba("#1e50c8", 0.5)).toBe("rgba(30, 80, 200, 0.5)");
    expect(hexToRgba("98bcff", 0.12)).toBe("rgba(152, 188, 255, 0.12)");
    for (const palette of [LIGHT_PALETTE, DARK_PALETTE]) {
      for (const hex of [palette.accent, palette.positive, palette.warning, palette.danger]) {
        expect(hexToRgba(hex, 0.1)).toMatch(/^rgba\(\d+, \d+, \d+, 0\.1\)$/);
      }
    }

    // Chocobo thresholds: monotone non-decreasing in a, non-increasing in u, aligned edges.
    for (const u of [1, 2, 3, 4] as const) {
      const row = CHOCOBO_THRESHOLDS[u];
      expect(row).toHaveLength(40);
      for (let a = 1; a < 40; a += 1) {
        expect(row[a]!).toBeGreaterThanOrEqual(row[a - 1]!);
      }
      const opt = buildChocoboThresholdOption(LIGHT_PALETTE, u, 0);
      const s = (opt.series as Array<{ markArea?: unknown; markPoint?: { label?: { align?: string } } }>)[0]!;
      expect(Boolean(s.markArea)).toBe(u === 1);
      expect(s.markPoint?.label?.align).toBe("left");
    }
    for (let a = 0; a < 40; a += 1) {
      expect(CHOCOBO_THRESHOLDS[1][a]!).toBeGreaterThanOrEqual(CHOCOBO_THRESHOLDS[2][a]!);
      expect(CHOCOBO_THRESHOLDS[2][a]!).toBeGreaterThanOrEqual(CHOCOBO_THRESHOLDS[3][a]!);
      expect(CHOCOBO_THRESHOLDS[3][a]!).toBeGreaterThanOrEqual(CHOCOBO_THRESHOLDS[4][a]!);
    }
    expect(CHOCOBO_REGIMES.every((r) => r.pct < 12.5)).toBe(true);

    // Fleet cluster, dumbbell, and budget charts across all 3 budgets.
    for (const budget of [0.1, 0.5, 1.0] as const) {
      const cluster = buildFleetClusterOption(LIGHT_PALETTE, budget, FLEET_DATA);
      const series = cluster.series as CustomSeriesLike[];
      const totalPts = series
        .filter((s) => s.type === "scatter")
        .reduce((acc, s) => acc + (s.data?.length ?? 0), 0);
      expect(totalPts).toBe(23);

      const dumbbell = buildFleetDumbbellOption(LIGHT_PALETTE, budget, FLEET_DATA);
      const liftSeries = (dumbbell.series as CustomSeriesLike[]).find((s) => s.name === "Lift Labels");
      expect((liftSeries?.data ?? []).length).toBeGreaterThan(0);

      const budgetOpt = buildFleetBudgetOption(LIGHT_PALETTE, budget, FLEET_DATA);
      expect((budgetOpt.series as CustomSeriesLike[]).length).toBe(4);
    }

    // Systems scaling arithmetic invariants.
    for (const run of EXPANSE_SCALING_RUNS) {
      expect(run.computeMs + run.allreduceWaitMs).toBeCloseTo(run.totalMs, 1);
      expect((run.allreduceWaitMs / run.totalMs) * 100).toBeCloseTo(run.commSharePct, 1);
    }

    // Tagmeme cluster without prior emits reference trap path and clamps extreme coordinates.
    const targetPreset = TAGMEME_DATA.presets.find((p) => p.id === "target")!;
    const report = analyzeDraftAgainstProfile(targetPreset.text, TAGMEME_DATA);
    const noPrior = buildTagmemeClusterOption(DARK_PALETTE, TAGMEME_DATA, {
      ...report,
      structuralAlignmentZ: 9.9,
      surfaceAlignmentZ: -9.9,
    });
    const noPriorSeries = noPrior.series as CustomSeriesLike[];
    expect(noPriorSeries.some((s) => s.name === "Reference trap path")).toBe(true);
    const activeSeries = noPriorSeries.find((s) => s.name === "Active draft");
    const activeCoord = (activeSeries?.data as Array<[number, number, string]>)[0]!;
    expect(activeCoord[0]).toBe(1.6);
    expect(activeCoord[1]).toBe(-1.6);
  });

  it("executes tooltip formatters and custom renderItem callbacks safely across chart builders", () => {
    const builders = [
      buildClassifierBenchmarkOption(LIGHT_PALETTE, CLASSIFIER_DATA),
      buildFleetBudgetOption(LIGHT_PALETTE, 1.0, FLEET_DATA),
      buildPatchEvalDiffOption(LIGHT_PALETTE, "grouped", PATCH_EVAL_DATA),
      buildFleetClusterOption(LIGHT_PALETTE, 1.0, FLEET_DATA),
      buildFleetDumbbellOption(LIGHT_PALETTE, 1.0, FLEET_DATA),
      buildClassifierCalibrationOption(LIGHT_PALETTE, CLASSIFIER_DATA),
      buildTagmemeClusterOption(
        LIGHT_PALETTE,
        TAGMEME_DATA,
        analyzeDraftAgainstProfile(TAGMEME_DATA.presets[0]!.text, TAGMEME_DATA),
      ),
      buildChocoboLadderOption(LIGHT_PALETTE),
      buildChocoboThresholdOption(LIGHT_PALETTE, 1, 34),
      buildSystemsScalingOption(LIGHT_PALETTE, "breakdown"),
    ];

    for (const opt of builders) {
      const tooltip = opt.tooltip as { formatter?: (raw: unknown) => string } | undefined;
      if (tooltip?.formatter) {
        expect(typeof tooltip.formatter([{ dataIndex: 0 }])).toBe("string");
        expect(tooltip.formatter([])).toBe("");
        expect(tooltip.formatter([{ dataIndex: 999 }])).toBe("");
      }

      const series = (opt.series ?? []) as Array<{
        type?: string;
        data?: unknown[];
        renderItem?: (params: unknown, api: { value: (i: number) => number | string; coord: (p: [number, number]) => [number, number] }) => unknown;
      }>;
      for (const s of series) {
        if (s.type === "custom" && s.renderItem && s.data && s.data.length > 0) {
          const row = s.data[0] as Array<number | string>;
          const rendered = s.renderItem(
            {},
            {
              value: (i: number) => row[i] ?? 0,
              coord: ([x, y]) => [x * 10, y * 10],
            },
          );
          expect(rendered).toBeTruthy();
        }
      }
    }
  });
});
