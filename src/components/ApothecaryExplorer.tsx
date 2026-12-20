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

type OutcomeTone = "positive" | "accent" | "warning" | "neutral";

interface ThreadOutcomeSegment {
  label: string;
  count: number;
  tone: OutcomeTone;
}

interface ScenarioPresentation {
  shortOutcome: string;
  businessGuard: string;
  segments: readonly ThreadOutcomeSegment[];
}

const TONE_SWATCH: Record<OutcomeTone, string> = {
  positive: "var(--positive)",
  accent: "var(--accent)",
  warning: "var(--warning)",
  neutral: "var(--border-strong)",
};

const SCENARIO_PRESENTATION: Record<string, ScenarioPresentation> = {
  oversell: {
    shortOutcome: "10 sold · 6 blocked · 0 oversells",
    businessGuard:
      "Stops concurrent checkouts from selling more scarce bottles than exist on the shelf.",
    segments: [
      { label: "10 committed sales", count: 10, tone: "positive" },
      { label: "6 cleanly blocked (out of stock)", count: 6, tone: "neutral" },
    ],
  },
  overdraft: {
    shortOutcome: "5 funded · 11 blocked · 25g left",
    businessGuard:
      "Prevents parallel barrel orders from spending past the 500g shop cash balance.",
    segments: [
      { label: "5 funded orders (475g)", count: 5, tone: "positive" },
      { label: "11 cleanly blocked (cash guard)", count: 11, tone: "neutral" },
    ],
  },
  idempotency_storm: {
    shortOutcome: "4 commits · 12 cached replays",
    businessGuard:
      "Prevents duplicate charges when client retries collide on the same checkout key.",
    segments: [
      { label: "4 fresh commits", count: 4, tone: "positive" },
      { label: "12 cached replays (HTTP 200)", count: 12, tone: "accent" },
    ],
  },
  mixed_rw: {
    shortOutcome: "0 torn reads · 6 MVCC readers",
    businessGuard:
      "Keeps financial statements consistent while active checkouts write to the ledger.",
    segments: [
      { label: "16 WAL writers", count: 16, tone: "positive" },
      { label: "6 MVCC snapshot readers", count: 6, tone: "accent" },
    ],
  },
  deferred_control: {
    shortOutcome: "0 IMMEDIATE vs. 7 DEFERRED errors",
    businessGuard:
      "Negative control proving why BEGIN IMMEDIATE avoids read to write upgrade failures.",
    segments: [
      { label: "1 committed upgrade", count: 1, tone: "positive" },
      { label: "7 DEFERRED busy snapshots (0 under IMMEDIATE)", count: 7, tone: "warning" },
    ],
  },
};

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
  const activeMeta = SCENARIO_PRESENTATION[activeScenario.id]!;
  const totalSegmentCount = activeMeta.segments.reduce((acc, seg) => acc + seg.count, 0);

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
        <div className={isDeck ? "mb-3 flex justify-end" : "mb-6 space-y-4"}>
          {!isDeck && (
            <div className="max-w-3xl">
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
            </div>
          )}

          <div
            role="group"
            aria-label="Select online adaptation metric view"
            className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-lg bg-[var(--control-track)] p-1"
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
          <div className="mb-5 max-w-3xl">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              SQLite WAL Concurrency Harness · threading.Barrier Stress Suite
            </p>
            <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--ink)]">
              Zero oversells, overdrafts, or torn reads across 5 contention storms
            </h3>
          </div>

          <div className="grid gap-5 lg:grid-cols-12 lg:items-stretch">
            <div
              role="group"
              aria-label="Select WAL concurrency scenario"
              className="flex flex-col gap-2 lg:col-span-5"
            >
              {APOTHECARY_DATA.walStressScenarios.map((scenario) => {
                const active = scenario.id === activeScenario.id;
                const meta = SCENARIO_PRESENTATION[scenario.id]!;
                return (
                  <button
                    key={scenario.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedScenarioId(scenario.id)}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--ink)]">
                        {scenario.label}
                      </span>
                      <span
                        className="rounded px-1.5 py-0.5 font-mono text-xs font-semibold"
                        style={{
                          backgroundColor: "var(--positive-soft)",
                          color: "var(--positive)",
                        }}
                      >
                        {scenario.invariantsOk ? "PASS" : "FAIL"}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                      <span>{meta.shortOutcome}</span>
                      <span className="shrink-0 font-mono text-xs tabular-nums">
                        {scenario.workers} threads
                      </span>
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-5 lg:col-span-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                    {activeScenario.label} · {activeScenario.workers} Concurrent Threads
                  </p>
                  <span
                    className="rounded-md px-2 py-0.5 font-mono text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--positive-soft)",
                      color: "var(--positive)",
                    }}
                  >
                    GAAP Audit: {activeScenario.invariantsOk ? "100% PASS" : "FAIL"}
                  </span>
                </div>

                <p className="mt-2 font-mono text-xl font-bold tracking-tight text-[var(--ink)]">
                  {activeScenario.keyMetric}
                </p>

                <div className="mt-4">
                  <div
                    className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--border)]"
                    role="img"
                    aria-label={`Thread outcomes for ${activeScenario.label}: ${activeMeta.segments.map((s) => s.label).join(", ")}`}
                  >
                    {activeMeta.segments.map((segment) => {
                      const pct = (segment.count / totalSegmentCount) * 100;
                      return (
                        <div
                          key={segment.label}
                          style={{
                            width: `${pct}%`,
                            backgroundColor: TONE_SWATCH[segment.tone],
                          }}
                        />
                      );
                    })}
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[var(--ink-muted)]">
                    {activeMeta.segments.map((segment) => (
                      <span key={segment.label} className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: TONE_SWATCH[segment.tone] }}
                        />
                        <span>{segment.label}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 grid gap-4 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Business Guard
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink)]">
                      {activeMeta.businessGuard}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      SQLite Mechanism
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                      {activeScenario.summary}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[var(--border)] pt-4 font-mono text-xs">
                <div>
                  <span className="block text-[var(--ink-muted)]">SQLITE_BUSY</span>
                  <span className="mt-0.5 block text-sm font-semibold tabular-nums text-[var(--ink)]">
                    {activeScenario.sqliteBusyErrors}
                  </span>
                </div>
                <div>
                  <span className="block text-[var(--ink-muted)]">p95 Latency</span>
                  <span className="mt-0.5 block text-sm font-semibold tabular-nums text-[var(--ink)]">
                    {activeScenario.p95Ms.toFixed(1)} ms
                  </span>
                </div>
                <div>
                  <span className="block text-[var(--ink-muted)]">Ledger Drift</span>
                  <span className="mt-0.5 block text-sm font-semibold tabular-nums text-[var(--positive)]">
                    0 cp
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4 text-xs text-[var(--ink-muted)]">
            <p>
              Durability tradeoff:{" "}
              <strong className="font-mono text-[var(--ink)]">
                {APOTHECARY_DATA.syncComparison.fullWritesPerSec.toLocaleString()} w/s
              </strong>{" "}
              under <code className="font-mono">synchronous=FULL</code> vs.{" "}
              <strong className="font-mono text-[var(--ink)]">
                {APOTHECARY_DATA.syncComparison.normalWritesPerSec.toLocaleString()} w/s
              </strong>{" "}
              under <code className="font-mono">NORMAL</code>.
            </p>
            <p>
              Checkpoint:{" "}
              <strong className="font-mono text-[var(--ink)]">
                {APOTHECARY_DATA.syncComparison.walFramesCheckpointed}/
                {APOTHECARY_DATA.syncComparison.walFramesCheckpointed}
              </strong>{" "}
              WAL frames flushed on <code className="font-mono">PASSIVE</code>.
            </p>
          </div>
        </section>
      )}

      {!isDeck && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            <figure className="space-y-2.5 lg:col-span-6">
              <img
                src="/images/apothecary-shop-floor.png"
                alt="Rey and Finn's Apothecary pixel art dispensary floor with two miniature dachshunds resting on doggy beds"
                width={480}
                height={270}
                className="w-full rounded-lg border border-[var(--border)] [image-rendering:pixelated]"
              />
              <figcaption className="text-xs leading-relaxed text-[var(--ink-muted)]">
                Rey (left) and Finn (right) keep watch from their beds on the live dispensary floor,
                where the local React and FastAPI workbench runs inventory, ledger audits, and
                seasonal drift simulations.
              </figcaption>
            </figure>

            <div className="space-y-3 lg:col-span-6">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                Local Interactive Workbench · React 19 + FastAPI + MCP
              </p>
              <h3 className="text-lg font-semibold tracking-tight text-[var(--ink)]">
                Live dispensary floor backed by the ledger and medallion pipeline
              </h3>
              <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                <li>
                  <strong className="text-[var(--ink)]">Animated shop canvas:</strong> Drives Rey,
                  Finn, and seasonal adventurer traffic directly from committed SQLite transactions
                  across six tabs.
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Local medallion pipeline:</strong> Rebuilds
                  Bronze event logs, Silver Pydantic contracts with quarantine, and watermarked Gold
                  marts inside one transaction.
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Offline MCP guardrails:</strong> Exposes
                  read and audit tools over local stdio so an agent can inspect stock, margins, and
                  accounting health without bypassing ledger rules.
                </li>
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
