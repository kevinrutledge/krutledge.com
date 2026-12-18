"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type * as echarts from "echarts";
import {
  TAGMEME_DATA,
  analyzeDraftAgainstProfile,
} from "@/domains/tagmeme/analyzer";
import { CHART_MONO_FONT, buildTagmemeClusterOption } from "@/lib/charts";
import { EChartCanvas, type ChartPalette } from "./EChartCanvas";

interface AutoSizeTextareaProps {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  className: string;
  maxHeightPx?: number;
}

/**
 * Textarea that fits its full text height automatically across preset switches,
 * typing, and viewport resizes so readers never have to drag a resize handle.
 */
function AutoSizeTextarea({
  ariaLabel,
  value,
  onChange,
  className,
  maxHeightPx,
}: AutoSizeTextareaProps) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  const syncHeight = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight =
      maxHeightPx !== undefined ? Math.min(el.scrollHeight, maxHeightPx) : el.scrollHeight;
    el.style.height = `${nextHeight}px`;
  }, [maxHeightPx]);

  useEffect(() => {
    syncHeight();
  }, [value, syncHeight]);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let lastWidth = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth) {
        lastWidth = el.clientWidth;
        syncHeight();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [syncHeight]);

  return (
    <textarea
      ref={ref}
      aria-label={ariaLabel}
      rows={1}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={className}
    />
  );
}

function formatAxisLabel(axisPosition: number): string {
  if (axisPosition >= 0.75) {
    return "Matches target engineering prose";
  }
  if (axisPosition >= 0.35) {
    return "Mixed structural profile";
  }
  return "Close to stiff contrast prose";
}

interface TagmemeAnalyzerProps {
  mode?: "full" | "deck" | "article";
}

export function TagmemeAnalyzer({ mode = "full" }: TagmemeAnalyzerProps) {
  const defaultPreset =
    TAGMEME_DATA.presets.find((preset) => preset.id === "target") ?? TAGMEME_DATA.presets[0]!;
  const [deckTab, setDeckTab] = useState<"cluster" | "deviations">("cluster");
  const [selectedPresetId, setSelectedPresetId] = useState<string>(defaultPreset.id);
  const [draftText, setDraftText] = useState<string>(defaultPreset.text);
  const [compareAgainstContrast, setCompareAgainstContrast] = useState<boolean>(
    Boolean(defaultPreset.priorId),
  );

  const contrastPreset = useMemo(
    () => TAGMEME_DATA.presets.find((preset) => preset.id === "contrast"),
    [],
  );

  const priorReport = useMemo(
    () =>
      compareAgainstContrast && contrastPreset
        ? analyzeDraftAgainstProfile(contrastPreset.text, TAGMEME_DATA)
        : undefined,
    [compareAgainstContrast, contrastPreset],
  );

  const report = useMemo(() => {
    const priorText = compareAgainstContrast ? contrastPreset?.text : undefined;
    return analyzeDraftAgainstProfile(draftText, TAGMEME_DATA, priorText);
  }, [draftText, compareAgainstContrast, contrastPreset]);

  const buildClusterOption = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption =>
      buildTagmemeClusterOption(palette, TAGMEME_DATA, report, priorReport),
    [priorReport, report],
  );

  function handleSelectPreset(presetId: string): void {
    const preset = TAGMEME_DATA.presets.find((item) => item.id === presetId);
    if (!preset) {
      return;
    }
    setSelectedPresetId(preset.id);
    setDraftText(preset.text);
    setCompareAgainstContrast(Boolean(preset.priorId));
  }

  const buildDeviationOption = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption => {
      const topDeviations = report.deviations.slice(0, 7);
      const labels = topDeviations.map((item) => item.label);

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
            const item = topDeviations[first?.dataIndex ?? 0];
            if (!item) {
              return "";
            }
            const dirLabel = item.direction === "too_high" ? "Higher than target" : "Lower than target";
            return [
              `<strong>${item.label}</strong> (${item.category})`,
              `<div style="margin:4px 0;color:${palette.muted}">${item.plainMeaning}</div>`,
              `Draft: <strong>${item.draftValue.toFixed(2)}</strong> ${item.unit} vs Target mean: <strong>${item.targetMean.toFixed(2)}</strong>`,
              `Distance: <strong>+${item.awayZ.toFixed(2)}σ</strong> away from target · ${dirLabel}`,
            ].join("<br/>");
          },
        },
        grid: {
          top: 16,
          right: 56,
          bottom: 42,
          left: 168,
        },
        xAxis: {
          type: "value",
          name: "Distance from target (σ units)",
          nameLocation: "middle",
          nameGap: 26,
          nameTextStyle: { color: palette.muted, fontSize: 11 },
          axisLabel: { color: palette.muted, fontSize: 11, formatter: "{value}σ" },
          splitLine: { lineStyle: { color: palette.gridLine, type: "dashed" } },
        },
        yAxis: {
          type: "category",
          inverse: true,
          data: labels,
          axisLine: { lineStyle: { color: palette.gridLine } },
          axisTick: { show: false },
          axisLabel: { color: palette.ink, fontSize: 12 },
        },
        series: [
          {
            type: "bar",
            barWidth: 18,
            data: topDeviations.map((item) => ({
              value: Number(item.awayZ.toFixed(2)),
              itemStyle: {
                color: item.category === "structural" ? palette.accent : palette.warning,
                borderRadius: [0, 4, 4, 0],
              },
            })),
            label: {
              show: true,
              position: "right",
              color: palette.ink,
              fontSize: 11,
              fontWeight: 600,
              fontFamily: CHART_MONO_FONT,
              formatter: (p: { value?: unknown }) => `${Number(p.value ?? 0).toFixed(2)}σ`,
            },
          },
        ],
      };
    },
    [report.deviations],
  );

  const sentenceTags = useMemo(() => {
    const map = new Map<number, string[]>();
    for (const deviation of report.deviations) {
      if (
        deviation.name === "sentence_length_mean" ||
        deviation.name === "sentence_length_std" ||
        deviation.name === "paragraph_length_mean"
      ) {
        continue;
      }
      for (const sentenceNum of deviation.sentences) {
        const list = map.get(sentenceNum) ?? [];
        list.push(deviation.label);
        map.set(sentenceNum, list);
      }
    }
    return map;
  }, [report.deviations]);

  const clampedAxisPercent = Math.max(0, Math.min(100, report.axisPosition * 100));

  if (mode === "deck" || mode === "article") {
    const isArticle = mode === "article";
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex max-w-full flex-wrap gap-1 rounded-lg bg-[var(--control-track)] p-1">
            {(
              [
                { id: "cluster", label: "Live Scorer & 2D Cluster" },
                { id: "deviations", label: "Deviations & Sentences" },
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

          <div className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg bg-[var(--control-track)] p-1">
            {TAGMEME_DATA.presets.map((preset) => {
              const active = selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--surface)] text-[var(--ink)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                  style={{
                    boxShadow: active ? "inset 0 0 0 1px var(--border-strong)" : "none",
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {deckTab === "cluster" ? (
          <div
            className={
              isArticle
                ? "space-y-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
                : "grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:grid-cols-12"
            }
          >
            <div
              className={
                isArticle
                  ? "space-y-3"
                  : "flex flex-col justify-between space-y-3 lg:col-span-5"
              }
            >
              <div className="grid grid-cols-3 divide-x divide-[var(--border)] rounded-lg bg-[var(--surface-subtle)]">
                <div className="p-2.5">
                  <p className="font-mono text-xs uppercase text-[var(--ink-muted)]">Axis</p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--ink)]">
                    {report.axisPosition.toFixed(2)}
                  </p>
                </div>
                <div className="p-2.5">
                  <p className="font-mono text-xs uppercase text-[var(--ink-muted)]">Burrows</p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--ink)]">
                    {report.burrowsDelta.toFixed(2)}
                  </p>
                </div>
                <div className="p-2.5">
                  <p className="font-mono text-xs uppercase text-[var(--ink-muted)]">Cosine</p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--ink)]">
                    {report.cosineDelta.toFixed(2)}
                  </p>
                </div>
              </div>

              <AutoSizeTextarea
                ariaLabel="Draft prose to score with tagmeme"
                value={draftText}
                onChange={(nextValue) => {
                  setDraftText(nextValue);
                  setSelectedPresetId("custom");
                }}
                maxHeightPx={isArticle ? undefined : 170}
                className={
                  isArticle
                    ? "min-h-[4.5rem] w-full resize-none overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3 text-base leading-relaxed text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
                    : "min-h-[4.5rem] w-full resize-none overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-2.5 text-base leading-relaxed text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
                }
              />

              {report.warnings.length > 0 ? (
                <div
                  role="status"
                  className="border-l-2 py-2 pl-3 text-sm leading-relaxed"
                  style={{
                    borderLeftColor: "var(--warning)",
                    backgroundColor: "var(--warning-soft)",
                  }}
                >
                  <span className="font-mono text-xs font-semibold text-[var(--warning)]">
                    {report.warnings[0]?.code}:
                  </span>{" "}
                  <span className="text-[var(--ink)]">{report.warnings[0]?.message}</span>
                </div>
              ) : (
                <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                  {formatAxisLabel(report.axisPosition)}. Pick{" "}
                  <strong className="text-[var(--ink)]">Surface-only edit</strong> above to watch
                  the active diamond stall in the upper-left trap.
                </p>
              )}
            </div>

            <div className={isArticle ? "min-w-0" : "min-w-0 lg:col-span-7"}>
              <EChartCanvas
                buildOption={buildClusterOption}
                height={isArticle ? 310 : 240}
                minWidth={460}
                ariaLabel="Two-dimensional cluster scatter plot of structural alignment on x against surface punctuation alignment on y"
              />
            </div>
          </div>
        ) : (
          <div
            className={
              isArticle
                ? "space-y-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
                : "grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:grid-cols-12"
            }
          >
            <div className={isArticle ? "min-w-0" : "min-w-0 lg:col-span-7"}>
              {report.deviations.length === 0 ? (
                <div className="border-l-2 border-[var(--positive)] bg-[var(--positive-soft)] p-4 text-sm text-[var(--ink)]">
                  No features deviate away from the target voice beyond the 0.50 SD foregrounding
                  threshold.
                </div>
              ) : (
                <EChartCanvas
                  buildOption={buildDeviationOption}
                  height={isArticle ? 290 : 235}
                  minWidth={480}
                  ariaLabel="Horizontal bar chart of foregrounded away-from-target stylometric deviations"
                />
              )}
            </div>
            <div
              className={
                isArticle
                  ? "divide-y divide-[var(--border)] border-t border-[var(--border)] pt-3"
                  : "max-h-[245px] divide-y divide-[var(--border)] overflow-y-auto lg:col-span-5"
              }
            >
              {report.sentences.map((sentenceText, idx) => {
                const sentenceNumber = idx + 1;
                const flags = sentenceTags.get(sentenceNumber) ?? [];
                return (
                  <div
                    key={sentenceNumber}
                    className="border-l-2 py-2.5 pl-3 text-sm leading-relaxed"
                    style={{
                      borderLeftColor: flags.length > 0 ? "var(--warning)" : "transparent",
                      backgroundColor: flags.length > 0 ? "var(--warning-soft)" : "transparent",
                    }}
                  >
                    <p className="text-[var(--ink)]">
                      <span className="mr-1.5 font-mono text-xs text-[var(--ink-muted)]">
                        S{sentenceNumber}
                      </span>
                      {sentenceText}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Preset & Input Card */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-3xl">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Live Deterministic Scorer · Zero LLM Calls
            </p>
            <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
              Paste prose or pick a preset to separate structural drift from punctuation cleanup
            </h3>
          </div>
          <span className="inline-flex w-fit rounded bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--ink-muted)]">
            {report.wordCount} words · {report.sentenceCount} sentences
          </span>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="inline-flex max-w-full flex-wrap gap-1 rounded-lg bg-[var(--control-track)] p-1">
            {TAGMEME_DATA.presets.map((preset) => {
              const active = selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--surface)] text-[var(--ink)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                  style={{
                    boxShadow: active ? "inset 0 0 0 1px var(--border-strong)" : "none",
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          {selectedPresetId === "target" && (
            <span className="text-sm text-[var(--ink-muted)]">
              Tip: click <strong className="text-[var(--ink)]">Surface-only edit</strong> to trigger
              the anti-gaming referee live.
            </span>
          )}
        </div>

        <AutoSizeTextarea
          ariaLabel="Draft prose to score with tagmeme"
          value={draftText}
          onChange={(nextValue) => {
            setDraftText(nextValue);
            setSelectedPresetId("custom");
          }}
          className="min-h-[5.5rem] w-full max-w-[65ch] resize-none overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 text-base leading-relaxed text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none sm:text-[15px]"
        />

        <div className="mt-3 flex max-w-[65ch] flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={compareAgainstContrast}
              onChange={(event) => setCompareAgainstContrast(event.target.checked)}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            <span>Compare against prior stiff contrast draft (enables surface-only edit detector)</span>
          </label>
          <span className="font-mono">Profile: {TAGMEME_DATA.profileName}</span>
        </div>

        {/* Inline Referee Warnings */}
        {report.warnings.length > 0 && (
          <div
            role="status"
            className="mt-5 border-l-2 py-3 pl-4"
            style={{
              borderLeftColor: "var(--warning)",
              backgroundColor: "var(--warning-soft)",
            }}
          >
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--warning)]">
              Anti-Gaming Referee Warning{report.warnings.length > 1 ? "s" : ""} Triggered
            </p>
            <ul className="mt-2 max-w-[65ch] space-y-2 text-sm leading-relaxed text-[var(--ink)]">
              {report.warnings.map((warning) => (
                <li key={warning.code} className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-2">
                  <span className="w-fit shrink-0 rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-xs font-semibold text-[var(--warning)]">
                    {warning.code}
                  </span>
                  <span>{warning.message}</span>
                  <span className="font-mono text-xs text-[var(--ink-muted)]">({warning.evidence})</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Three Core Scores (single hairline strip inside scorer card) */}
        <div className="mt-6 grid divide-y divide-[var(--border)] rounded-lg bg-[var(--surface-subtle)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Directional Axis Position
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--ink)]">
              {report.axisPosition.toFixed(2)}
            </p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--surface)]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${clampedAxisPercent}%`,
                  backgroundColor:
                    report.axisPosition >= 0.65
                      ? "var(--positive)"
                      : report.axisPosition >= 0.35
                        ? "var(--warning)"
                        : "var(--danger)",
                }}
              />
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
              0.00 = contrast, 1.00 = target. {formatAxisLabel(report.axisPosition)}.
            </p>
          </div>

          <div className="p-4">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Burrows&apos;s Delta (L₁ z-distance)
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--ink)]">
              {report.burrowsDelta.toFixed(3)}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
              Lower is closer to the target corpus mean across all 11 standardized features.
            </p>
          </div>

          <div className="p-4">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Cosine Delta (Vector Angle)
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--ink)]">
              {report.cosineDelta.toFixed(3)}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
              Measures directional alignment independent of overall feature magnitude (0.00 = identical).
            </p>
          </div>
        </div>
      </section>

      {/* 2D Structural vs Surface Cluster Plane */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="mb-4 max-w-3xl">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
            2D Stylometric Feature Plane · Silhouette = {TAGMEME_DATA.silhouetteScore2D.toFixed(3)}
          </p>
          <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
            Target and contrast prose form separate clusters, while surface-only edits stall in the
            upper-left trap
          </h3>
        </div>
        <EChartCanvas
          buildOption={buildClusterOption}
          height={295}
          minWidth={460}
          ariaLabel="Two-dimensional cluster scatter plot of structural alignment on x against surface punctuation alignment on y, showing target corpus, contrast corpus, and the live active draft"
        />
        <p className="mt-4 max-w-[65ch] border-t border-[var(--border)] pt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
          <strong className="text-[var(--ink)]">Note:</strong> Axes project structural features (x)
          and surface punctuation features (y) in standard-deviation units across the 10-document
          demo corpus (Silhouette {TAGMEME_DATA.silhouetteScore2D.toFixed(3)}). The dashed vector
          traces the reference cosmetic edit into the shaded upper-left trap, so selecting{" "}
          <strong className="text-[var(--ink)]">Surface-only edit</strong> above moves the active
          diamond straight onto that point.
        </p>
      </section>

      {/* Feature Deviations Chart + Sentence Attribution (single unified frame) */}
      <section className="grid divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        <div className="min-w-0 p-6 lg:col-span-7">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-[var(--ink)]">
              Foregrounded Away-From-Target Deviations
            </h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Blue bars mark structural prose defects, and amber bars mark surface punctuation
              habits.
            </p>
          </div>

          {report.deviations.length === 0 ? (
            <div className="border-l-2 border-[var(--positive)] bg-[var(--positive-soft)] p-4 text-sm text-[var(--ink)]">
              Zero features exceed the away-from-target threshold, so this draft aligns with the
              target profile on both structure and punctuation.
            </div>
          ) : (
            <EChartCanvas
              buildOption={buildDeviationOption}
              height={Math.max(180, Math.min(report.deviations.length, 7) * 42 + 64)}
              minWidth={480}
              ariaLabel="Horizontal bar chart ranking structural and surface stylometric deviations away from the target profile"
            />
          )}
        </div>

        <div className="p-6 lg:col-span-5">
          <h3 className="text-base font-semibold text-[var(--ink)]">Sentence Attribution</h3>
          <p className="mt-1 mb-4 text-sm text-[var(--ink-muted)]">
            Each flagged sentence shows which specific deviation fired there.
          </p>
          <ol className="divide-y divide-[var(--border)] text-sm leading-relaxed">
            {report.sentences.map((sentence, index) => {
              const sentenceNumber = index + 1;
              const tags = sentenceTags.get(sentenceNumber) ?? [];
              return (
                <li
                  key={sentenceNumber}
                  className="border-l-2 py-3 pl-3"
                  style={{
                    borderLeftColor: tags.length > 0 ? "var(--warning)" : "transparent",
                    backgroundColor: tags.length > 0 ? "var(--warning-soft)" : "transparent",
                  }}
                >
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold text-[var(--ink-muted)]">
                      S{sentenceNumber}
                    </span>
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-[var(--surface)] px-1.5 py-0.5 text-xs font-medium text-[var(--warning)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <p className="text-[var(--ink)]">{sentence}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </div>
  );
}
