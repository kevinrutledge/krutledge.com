"use client";

import { useCallback, useMemo, useState } from "react";
import type * as echarts from "echarts";
import {
  BODY_TERM_ODDS_RATIOS,
  CLASSIFIER_DATA,
  evaluatePolicyPosting,
  findMonotonicityViolations,
  summarizeModelLift,
} from "@/domains/classifier/model";
import {
  buildClassifierBenchmarkOption,
  buildClassifierCalibrationOption,
  hexToRgba,
} from "@/lib/charts";
import { EChartCanvas, type ChartPalette } from "./EChartCanvas";

interface ClassifierExplorerProps {
  mode?: "full" | "deck" | "article";
}

export function ClassifierExplorer({ mode = "full" }: ClassifierExplorerProps) {
  const [deckTab, setDeckTab] = useState<"benchmark" | "spline" | "calibration">(
    mode === "article" ? "spline" : "benchmark",
  );
  const [yearsRequired, setYearsRequired] = useState<number>(5);
  const [hasSeniorTerms, setHasSeniorTerms] = useState<boolean>(false);
  const [hasGradDegreeTerms, setHasGradDegreeTerms] = useState<boolean>(false);
  const [hasNewGradTerms, setHasNewGradTerms] = useState<boolean>(false);

  const testLift = useMemo(() => summarizeModelLift(CLASSIFIER_DATA, "test"), []);
  const temporalLift = useMemo(() => summarizeModelLift(CLASSIFIER_DATA, "temporal"), []);
  const violations = useMemo(
    () => findMonotonicityViolations(CLASSIFIER_DATA.yearsCurve),
    [],
  );

  const evaluation = useMemo(
    () =>
      evaluatePolicyPosting({
        yearsRequired,
        hasSeniorTerms,
        hasGradDegreeTerms,
        hasNewGradTerms,
      }),
    [yearsRequired, hasSeniorTerms, hasGradDegreeTerms, hasNewGradTerms],
  );

  const isDeck = mode === "deck";
  const isArticle = mode === "article";
  const isTabbed = isDeck || isArticle;

  const buildBenchmarkOption = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption =>
      buildClassifierBenchmarkOption(palette, CLASSIFIER_DATA, isDeck),
    [isDeck],
  );

  const buildCalibrationOption = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption =>
      buildClassifierCalibrationOption(palette, CLASSIFIER_DATA),
    [],
  );

  const buildSplineOption = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption => {
      const curve = CLASSIFIER_DATA.yearsCurve;
      const bodyOffset = evaluation.logOdds - evaluation.baseSplineLogOdds;
      const shiftedSeries = curve.map((point) => [
        point.years,
        Number((point.logOdds + bodyOffset).toFixed(3)),
      ]);
      const baseSeries = curve.map((point) => [point.years, point.logOdds]);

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
            const note = curve.find((point) => point.years === yr)?.annotation;
            return [
              `<strong>${yr} years required</strong>`,
              `Log-odds: <strong>${logOdds >= 0 ? "+" : ""}${logOdds.toFixed(2)}</strong>`,
              `Predicted positive probability: <strong>${prob.toFixed(1)}%</strong>`,
              note ? `<div style="margin-top:4px;color:${palette.muted}">${note}</div>` : "",
            ].join("<br/>");
          },
        },
        grid: {
          top: 38,
          right: 24,
          bottom: 42,
          left: 58,
        },
        xAxis: {
          type: "value",
          min: 0,
          max: 12,
          interval: 2,
          name: "Required years of experience",
          nameLocation: "middle",
          nameGap: 26,
          nameTextStyle: { color: palette.muted, fontSize: 11 },
          axisLabel: { color: palette.muted, fontSize: 11, formatter: "{value} yr" },
          splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
        },
        yAxis: {
          type: "value",
          min: -6,
          max: 6,
          interval: 2,
          name: "Log-odds",
          nameLocation: "middle",
          nameGap: 36,
          nameTextStyle: { color: palette.muted, fontSize: 11 },
          axisLabel: { color: palette.muted, fontSize: 11 },
          splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
        },
        series: [
          {
            name: "Active policy curve",
            type: "line",
            smooth: false,
            symbol: "circle",
            symbolSize: 7,
            data: shiftedSeries,
            lineStyle: { color: palette.accent, width: 2.5 },
            itemStyle: { color: palette.accent },
            markLine: {
              silent: true,
              symbol: "none",
              data: [
                {
                  yAxis: 0,
                  lineStyle: { color: palette.muted, type: "dashed", width: 1 },
                  label: {
                    formatter: "50% (0.0)",
                    position: "insideStartTop",
                    color: palette.muted,
                    fontSize: 11,
                  },
                },
                {
                  xAxis: yearsRequired,
                  lineStyle: {
                    color: evaluation.inReach ? palette.positive : palette.danger,
                    type: "solid",
                    width: 1.5,
                  },
                  label: {
                    position: "end",
                    distance: 6,
                    formatter: `${yearsRequired} yr`,
                    color: evaluation.inReach ? palette.positive : palette.danger,
                    fontSize: 11,
                    fontWeight: 600,
                  },
                },
              ],
            },
            markArea: {
              silent: true,
              data: [
                [
                  {
                    xAxis: 5,
                    itemStyle: {
                      color: hexToRgba(palette.accent, palette.isDark ? 0.11 : 0.07),
                    },
                    label: {
                      show: true,
                      position: "insideBottom",
                      color: palette.accent,
                      fontSize: 11,
                      fontWeight: 600,
                      formatter: "5→6\n-1.25",
                    },
                  },
                  { xAxis: 6 },
                ],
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
                      formatter: "9→12\n+0.89",
                    },
                  },
                  { xAxis: 12 },
                ],
              ],
            },
            markPoint: {
              symbol: "circle",
              symbolSize: 13,
              itemStyle: {
                color: evaluation.inReach ? palette.positive : palette.danger,
                borderColor: palette.surface,
                borderWidth: 2,
              },
              data: [{ coord: [yearsRequired, Number(evaluation.logOdds.toFixed(3))] }],
            },
          },
          ...(Math.abs(bodyOffset) > 0.001
            ? [
                {
                  name: "Base spline (no body toggles)",
                  type: "line",
                  smooth: false,
                  symbol: "none",
                  data: baseSeries,
                  lineStyle: { color: palette.muted, width: 1.5, type: "dotted" },
                },
              ]
            : []),
        ],
      };
    },
    [evaluation.baseSplineLogOdds, evaluation.inReach, evaluation.logOdds, yearsRequired],
  );

  return (
    <div className={isDeck ? "space-y-3" : "space-y-10"}>
      {isTabbed && (
        <div className="inline-flex max-w-full flex-wrap gap-1 rounded-lg bg-[var(--control-track)] p-1">
          {(
            [
              { id: "benchmark", label: "Temporal F1 Ladder" },
              { id: "spline", label: "B-Spline Policy Probe" },
              { id: "calibration", label: "Calibration (ECE 0.76%)" },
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
      )}

      {/* Section 1: Benchmark Chart */}
      {(!isTabbed || deckTab === "benchmark") && (
      <section className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] ${isDeck ? "p-4" : "p-6"}`}>
        <div className={`${isDeck ? "mb-2" : "mb-4"} flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between`}>
          <div className="max-w-3xl">
            {!isDeck && (
              <>
                <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                  Benchmark Comparison · 95% Bootstrap Intervals
                </p>
                <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
                  Served ONNX bundle beats TF-IDF by +{testLift.liftOverTfidf.toFixed(3)} test F1 and +
                  {temporalLift.liftOverTfidf.toFixed(3)} future temporal F1
                </h3>
              </>
            )}
          </div>
          <span className="inline-flex w-fit items-center rounded bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--ink)]">
            McNemar {CLASSIFIER_DATA.mcnemarPValueLabel}
          </span>
        </div>

        <EChartCanvas
          buildOption={buildBenchmarkOption}
          height={isDeck ? 235 : 290}
          minWidth={500}
          ariaLabel="Grouped horizontal bar chart comparing test and future temporal F1 scores with 95% confidence intervals across four classifier models"
        />

        {!isDeck && (
          <p className="mt-4 max-w-[65ch] border-t border-[var(--border)] pt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
            <strong className="text-[var(--ink)]">Method:</strong> Paired F1 scores with 95%
            bootstrap intervals across held-out test postings (blue, n ={" "}
            {CLASSIFIER_DATA.testHardRowCount.toLocaleString()}) and future temporal postings
            published later (green, n = {CLASSIFIER_DATA.temporalHardRowCount.toLocaleString()}). The
            served ONNX bundle drops 0.005 F1 under temporal shift while preserving McNemar{" "}
            {CLASSIFIER_DATA.mcnemarPValueLabel} over TF-IDF.
          </p>
        )}
      </section>
      )}

      {/* Section 2: Interactive B-spline Explorer */}
      {(!isTabbed || deckTab === "spline") && (
      <section className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] ${isDeck ? "p-4" : "p-6"}`}>
        {!isDeck && (
          <div className="mb-6 max-w-3xl">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Interactive Policy Probe · Monotonicity Audit
            </p>
            <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
              A 5-to-6 year floor drops odds by -1.23, while a 9-to-12 year uptick exposed teacher mislabels
            </h3>
            <p className="mt-1.5 max-w-[65ch] text-[15px] leading-relaxed text-[var(--ink-muted)]">
              Move the experience slider or toggle body signals to inspect how the interpretable
              policy-logistic model shifts predicted probability.
            </p>
          </div>
        )}

        <div className={isArticle ? "space-y-6" : "grid gap-6 lg:grid-cols-12"}>
          {/* Controls + Live Verdict (unboxed hairline structure inside single card) */}
          <div className={isArticle ? "space-y-4" : `${isDeck ? "space-y-3" : "space-y-5"} lg:col-span-5`}>
            <div className={`rounded-lg bg-[var(--surface-subtle)] ${isDeck ? "p-3" : "p-4"}`}>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="years-slider"
                  className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]"
                >
                  Required Experience Floor
                </label>
                <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ink)]">
                  {yearsRequired} {yearsRequired === 1 ? "year" : "years"}
                </span>
              </div>
              <input
                id="years-slider"
                type="range"
                min={0}
                max={12}
                step={1}
                value={yearsRequired}
                onChange={(event) => setYearsRequired(Number(event.target.value))}
                className="mt-2.5 w-full accent-[var(--accent)]"
              />
              <div className="mt-1 flex justify-between font-mono text-xs text-[var(--ink-muted)]">
                <span>0 yr</span>
                <span>3 yr</span>
                <span>6 yr</span>
                <span>9 yr</span>
                <span>12 yr</span>
              </div>
            </div>

            <div>
              <p className="mb-1.5 font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                Posting Body Modifiers (Empirical Odds Ratios)
              </p>
              <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
                <label className={`flex cursor-pointer items-center justify-between ${isDeck ? "py-1.5" : "py-2.5"} text-sm text-[var(--ink)]`}>
                  <span>
                    Senior / Staff / Principal terms{" "}
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      ({BODY_TERM_ODDS_RATIOS.senior.toFixed(2)}x)
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={hasSeniorTerms}
                    onChange={(event) => setHasSeniorTerms(event.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </label>

                <label className={`flex cursor-pointer items-center justify-between ${isDeck ? "py-1.5" : "py-2.5"} text-sm text-[var(--ink)]`}>
                  <span>
                    MS / PhD degree required{" "}
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      ({BODY_TERM_ODDS_RATIOS.gradDegree.toFixed(2)}x)
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={hasGradDegreeTerms}
                    onChange={(event) => setHasGradDegreeTerms(event.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </label>

                <label className={`flex cursor-pointer items-center justify-between ${isDeck ? "py-1.5" : "py-2.5"} text-sm text-[var(--ink)]`}>
                  <span>
                    Explicit new-grad signal{" "}
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      ({BODY_TERM_ODDS_RATIOS.newGrad.toFixed(2)}x)
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={hasNewGradTerms}
                    onChange={(event) => setHasNewGradTerms(event.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </label>
              </div>
            </div>

            {/* Live Prediction Readout */}
            <div
              className={`border-l-2 ${isDeck ? "p-3" : "p-4"}`}
              style={{
                borderLeftColor: evaluation.inReach ? "var(--positive)" : "var(--danger)",
                backgroundColor: evaluation.inReach ? "var(--positive-soft)" : "var(--danger-soft)",
              }}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                  Policy Model Verdict
                </span>
                <span
                  className="font-mono text-xs font-semibold"
                  style={{ color: evaluation.inReach ? "var(--positive)" : "var(--danger)" }}
                >
                  {evaluation.inReach ? "POSITIVE (IN REACH)" : "NEGATIVE (OUT OF REACH)"}
                </span>
              </div>
              <div className="mt-1 flex items-baseline gap-3">
                <span className={`font-mono ${isDeck ? "text-xl" : "text-2xl"} font-bold tabular-nums text-[var(--ink)]`}>
                  {(evaluation.inReachProbability * 100).toFixed(1)}%
                </span>
                <span className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
                  log-odds {evaluation.logOdds >= 0 ? "+" : ""}
                  {evaluation.logOdds.toFixed(2)}
                </span>
              </div>
              {!isDeck && (
                <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-[var(--ink-muted)]">
                  {evaluation.activeDrivers.map((driver) => (
                    <li key={driver}>{driver}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* B-spline Curve */}
          <div className={isArticle ? "flex min-w-0 flex-col justify-between" : "flex min-w-0 flex-col justify-between lg:col-span-7"}>
            <EChartCanvas
              buildOption={buildSplineOption}
              height={isDeck ? 255 : 320}
              minWidth={380}
              ariaLabel="Line chart of the fitted B-spline log-odds curve across 0 to 12 required years of experience, highlighting the 5 to 6 year drop and the 9 to 12 year monotonicity break"
            />
            {!isDeck && (
              <div className="mt-3 max-w-[65ch] border-t border-[var(--border)] pt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
                <strong className="text-[var(--ink)]">Detected monotonicity breaks ({violations.length}):</strong>
                <ul className="mt-1.5 space-y-1">
                  {violations.map((item) => (
                    <li key={`${item.fromYears}-${item.toYears}`}>
                      <span className="font-mono font-medium text-[var(--ink)]">
                        {item.fromYears}→{item.toYears} yr (+{item.logOddsRise.toFixed(2)}):
                      </span>{" "}
                      {item.explanation}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>
      )}

      {/* Section 3: Probability Calibration / Reliability Diagram */}
      {(!isTabbed || deckTab === "calibration") && (
      <section className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] ${isDeck ? "p-4" : "p-6"}`}>
        {!isDeck && (
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                Probability Calibration · {CLASSIFIER_DATA.calibration.rowCount.toLocaleString()} Future Temporal Postings
              </p>
              <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
                Served ONNX probabilities stay calibrated across time (ECE {CLASSIFIER_DATA.calibration.ece.toFixed(4)}, Brier {CLASSIFIER_DATA.calibration.brierScore.toFixed(4)})
              </h3>
            </div>
            <span className="inline-flex w-fit items-center rounded bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--ink)]">
              PR-AUC {CLASSIFIER_DATA.calibration.prAuc.toFixed(3)}
            </span>
          </div>
        )}

        <EChartCanvas
          buildOption={buildCalibrationOption}
          height={isDeck ? 255 : 310}
          minWidth={360}
          ariaLabel="Reliability calibration curve plotting predicted probability against observed positive rate across 10 bins on 4,104 future temporal postings against the y=x diagonal"
        />

        {!isDeck && (
          <p className="mt-4 max-w-[65ch] border-t border-[var(--border)] pt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
            <strong className="text-[var(--ink)]">Note:</strong> 10 equal-width probability bins
            across {CLASSIFIER_DATA.calibration.rowCount.toLocaleString()} future temporal postings
            (ECE {(CLASSIFIER_DATA.calibration.ece * 100).toFixed(2)}%, Brier{" "}
            {CLASSIFIER_DATA.calibration.brierScore.toFixed(4)}). Circle area scales with bin volume
            (2,407 negative and 1,240 positive postings sit in the 0-10% and 90-100% tails), the
            dashed diagonal marks calibrated probabilities, and the green line marks the deployed{" "}
            {(CLASSIFIER_DATA.calibration.threshold * 100).toFixed(1)}% decision threshold.
          </p>
        )}
      </section>
      )}
    </div>
  );
}
