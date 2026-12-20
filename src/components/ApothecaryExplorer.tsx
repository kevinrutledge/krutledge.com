"use client";

import { useCallback, useMemo, useState } from "react";
import type * as echarts from "echarts";
import {
  APOTHECARY_DATA,
  summarizeApothecaryBenchmark,
  type ApothecaryMetricView,
} from "@/domains/apothecary/model";
import { buildApothecaryRaceOption } from "@/lib/charts";
import { EChartCanvas, type ChartPalette } from "./EChartCanvas";

const VIEW_TABS: ReadonlyArray<{ key: ApothecaryMetricView; label: string }> = [
  { key: "gold", label: "Ending Gold (95% CI)" },
  { key: "trajectory", label: "Drift Over 16 Weeks" },
  { key: "l1", label: "Purist vs. Flex L1" },
  { key: "discovery", label: "Discovery % & Speed" },
];

interface ApothecaryExplorerProps {
  mode?: "full" | "deck" | "article";
}

export function ApothecaryExplorer({ mode = "full" }: ApothecaryExplorerProps) {
  const [selectedView, setSelectedView] = useState<ApothecaryMetricView>("gold");
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    APOTHECARY_DATA.walStressScenarios[0]!.id,
  );
  const isDeck = mode === "deck";

  const summary = useMemo(() => summarizeApothecaryBenchmark(APOTHECARY_DATA), []);
  const activeScenario = useMemo(
    () =>
      APOTHECARY_DATA.walStressScenarios.find((s) => s.id === selectedScenarioId) ??
      APOTHECARY_DATA.walStressScenarios[0]!,
    [selectedScenarioId],
  );

  const buildOption = useCallback(
    (palette: ChartPalette): echarts.EChartsCoreOption =>
      buildApothecaryRaceOption(palette, selectedView, APOTHECARY_DATA, isDeck),
    [selectedView, isDeck],
  );

  return (
    <div className={isDeck ? "space-y-3" : "space-y-8"}>
      <section
        className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] ${isDeck ? "p-4" : "p-6"}`}
      >
        <div
          className={`${isDeck ? "mb-3" : "mb-6"} flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between`}
        >
          <div className="max-w-3xl">
            {!isDeck && (
              <>
                <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                  Online Preference Discovery · {APOTHECARY_DATA.seasons} Seasons ·{" "}
                  {APOTHECARY_DATA.totalTicks.toLocaleString()} Ticks ({APOTHECARY_DATA.seeds} Seeds)
                </p>
                <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
                  Laplace GLM-TS leads profit at {summary.champion.endingGold.toLocaleString()}g,
                  while plasticity controls recover +
                  {APOTHECARY_DATA.plasticityAblation.goldGain.toLocaleString()}g for online neural
                  nets
                </h3>
              </>
            )}
          </div>

          <div
            role="group"
            aria-label="Select online adaptation metric view"
            className="inline-flex max-w-full shrink-0 flex-wrap items-center gap-1 rounded-lg bg-[var(--control-track)] p-1"
          >
            {VIEW_TABS.map((tab) => {
              const active = selectedView === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedView(tab.key)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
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
        </div>

        <div
          className={`${isDeck ? "mb-3" : "mb-5"} grid overflow-hidden divide-y divide-[var(--border)] rounded-lg bg-[var(--surface-subtle)] sm:grid-cols-3 sm:divide-x sm:divide-y-0`}
        >
          <div className={isDeck ? "p-3" : "p-4"} style={{ backgroundColor: "var(--positive-soft)" }}>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Profit Leader (Laplace GLM-TS)
            </p>
            <p
              className={`mt-1 font-mono ${isDeck ? "text-xl" : "text-2xl"} font-bold tabular-nums text-[var(--ink)]`}
            >
              {summary.champion.endingGold.toLocaleString()}g
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              {summary.champion.meanL1.toFixed(1)} ml mean L1 · {summary.champion.gmroi.toFixed(2)}x
              GMROI
            </p>
          </div>

          <div className={isDeck ? "p-3" : "p-4"}>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Neural Plasticity Recovery (S2-S4)
            </p>
            <p
              className={`mt-1 font-mono ${isDeck ? "text-xl" : "text-2xl"} font-bold tabular-nums text-[var(--ink)]`}
            >
              +{APOTHECARY_DATA.plasticityAblation.goldGain.toLocaleString()}g
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              -{APOTHECARY_DATA.plasticityAblation.l1ImprovementMl.toFixed(2)} ml L1 ·{" "}
              {summary.fastestDiscovery.discoveryPct.toFixed(1)}% discovery in{" "}
              {summary.fastestDiscovery.ttdTicks} ticks
            </p>
          </div>

          <div className={isDeck ? "p-3" : "p-4"}>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              GAAP &amp; WAL Invariants
            </p>
            <p
              className={`mt-1 font-mono ${isDeck ? "text-xl" : "text-2xl"} font-bold tabular-nums text-[var(--ink)]`}
            >
              100% Exact
            </p>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              0 oversells · 0 overdrafts · 0 torn reads (1 gp = 100 cp)
            </p>
          </div>
        </div>

        <EChartCanvas
          buildOption={buildOption}
          height={isDeck ? 215 : 295}
          minWidth={540}
          ariaLabel="Interactive online preference discovery benchmark across four seasons comparing heuristic, classical ML, continual neural networks, and seasonal oracle policies"
        />

        {!isDeck && (
          <p className="mt-4 max-w-[65ch] border-t border-[var(--border)] pt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
            <strong className="text-[var(--ink)]">Protocol:</strong> All adaptive learners start
            blind from six neutral simplex SKUs with {APOTHECARY_DATA.startingGold}g cash and a cap
            of {APOTHECARY_DATA.maxActiveSkus} active SKUs across {APOTHECARY_DATA.seasons} shifting
            seasons ({APOTHECARY_DATA.seeds} seeds, 95% t CI). Shared Newsvendor (s, S) bottling and
            clearance markdowns isolate model quality from inventory plumbing.
          </p>
        )}
      </section>

      {!isDeck && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                SQLite WAL Concurrency Harness · threading.Barrier Stress Suite
              </p>
              <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
                Zero oversells, overdrafts, or torn reads across 5 contention storms
              </h3>
            </div>

            <div
              role="group"
              aria-label="Select WAL concurrency scenario"
              className="inline-flex max-w-full shrink-0 flex-wrap items-center gap-1 rounded-lg bg-[var(--control-track)] p-1"
            >
              {APOTHECARY_DATA.walStressScenarios.map((scenario) => {
                const active = scenario.id === activeScenario.id;
                return (
                  <button
                    key={scenario.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedScenarioId(scenario.id)}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[var(--surface)] text-[var(--ink)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                    style={{
                      boxShadow: active ? "inset 0 0 0 1px var(--border-strong)" : "none",
                    }}
                  >
                    {scenario.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                  {activeScenario.label} · {activeScenario.workers} Concurrent Threads
                </p>
                <p className="mt-1.5 font-mono text-lg font-bold text-[var(--ink)]">
                  {activeScenario.keyMetric}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                  {activeScenario.summary}
                </p>
                <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[var(--border)] pt-3 font-mono text-xs">
                  <div>
                    <span className="block text-[var(--ink-muted)]">SQLITE_BUSY</span>
                    <span className="font-semibold text-[var(--ink)]">
                      {activeScenario.sqliteBusyErrors}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[var(--ink-muted)]">p95 Latency</span>
                    <span className="font-semibold text-[var(--ink)]">
                      {activeScenario.p95Ms.toFixed(1)} ms
                    </span>
                  </div>
                  <div>
                    <span className="block text-[var(--ink-muted)]">GAAP Audit</span>
                    <span className="font-semibold text-[var(--positive)]">
                      {activeScenario.invariantsOk ? "PASS (100%)" : "FAIL"}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                Sync benchmark:{" "}
                <strong className="font-mono text-[var(--ink)]">
                  {APOTHECARY_DATA.syncComparison.fullWritesPerSec.toLocaleString()} w/s
                </strong>{" "}
                under <code className="font-mono">synchronous=FULL</code> vs.{" "}
                <strong className="font-mono text-[var(--ink)]">
                  {APOTHECARY_DATA.syncComparison.normalWritesPerSec.toLocaleString()} w/s
                </strong>{" "}
                under <code className="font-mono">NORMAL</code>, flushing{" "}
                <strong className="font-mono text-[var(--ink)]">
                  {APOTHECARY_DATA.syncComparison.walFramesCheckpointed}/
                  {APOTHECARY_DATA.syncComparison.walFramesCheckpointed}
                </strong>{" "}
                WAL frames on <code className="font-mono">PASSIVE</code> checkpoint.
              </p>
            </div>

            <figure className="space-y-2 lg:col-span-5">
              <img
                src="/images/apothecary-shop-floor.png"
                alt="Rey and Finn's Apothecary pixel art dispensary floor with two miniature dachshunds on doggy beds"
                width={480}
                height={270}
                className="w-full rounded-lg border border-[var(--border)] [image-rendering:pixelated]"
              />
              <figcaption className="text-center text-xs text-[var(--ink-muted)]">
                Lossless indexed PNG-8 storefront rendered inside the local React 19 + FastAPI app
                with Rey (left) and Finn (right).
              </figcaption>
            </figure>
          </div>
        </section>
      )}
    </div>
  );
}
