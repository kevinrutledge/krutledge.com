import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  APOTHECARY_DATA,
  summarizeApothecaryBenchmark,
  type ApothecaryMetricView,
} from "@/domains/apothecary/model";
import {
  DARK_PALETTE,
  LIGHT_PALETTE,
  buildApothecaryRaceOption,
} from "@/lib/charts";
import { ALL_PROJECTS, FEATURED_PROJECTS, getProjectBySlug } from "@/lib/projects";

describe("rey-and-finn-apothecary showcase contract, metrics, and charts", () => {
  it("preserves exact parity with committed 5-seed online benchmark and WAL stress metrics", () => {
    const summary = summarizeApothecaryBenchmark(APOTHECARY_DATA);

    expect(APOTHECARY_DATA.seeds).toBe(5);
    expect(APOTHECARY_DATA.totalTicks).toBe(1344);
    expect(APOTHECARY_DATA.policies).toHaveLength(7);
    expect(APOTHECARY_DATA.policies.every((p) => p.invariantsPct === 100)).toBe(true);

    expect(summary.champion.endingGold).toBe(220843);
    expect(summary.champion.gmroi).toBeCloseTo(89.63, 2);
    expect(summary.champion.meanL1).toBeCloseTo(41.2, 1);

    expect(summary.fastestDiscovery.endingGold).toBe(191009);
    expect(summary.fastestDiscovery.discoveryPct).toBeCloseTo(47.5, 1);
    expect(summary.fastestDiscovery.ttdTicks).toBe(218);

    expect(APOTHECARY_DATA.plasticityAblation.goldGain).toBe(27026);
    expect(APOTHECARY_DATA.plasticityAblation.l1ImprovementMl).toBeCloseTo(7.53, 2);

    expect(APOTHECARY_DATA.walStressScenarios).toHaveLength(5);
    expect(APOTHECARY_DATA.walStressScenarios.every((s) => s.sqliteBusyErrors === 0 && s.invariantsOk)).toBe(true);
  });

  it("builds light and dark ECharts options across all four interactive views without label collisions", () => {
    const views: readonly ApothecaryMetricView[] = ["gold", "l1", "discovery", "trajectory"];
    for (const palette of [LIGHT_PALETTE, DARK_PALETTE]) {
      for (const view of views) {
        const option = buildApothecaryRaceOption(palette, view, APOTHECARY_DATA);
        const series = (option.series ?? []) as Array<{ name?: string; type?: string; data?: unknown[] }>;
        expect(series.length).toBeGreaterThanOrEqual(1);

        if (view === "gold") {
          const labelSeries = series.find((item) => item.name === "Value Labels");
          expect(labelSeries).toBeDefined();
          const rows = (labelSeries?.data ?? []) as Array<[number, number, number, string]>;
          expect(rows.length).toBe(APOTHECARY_DATA.policies.length);
          const xAxis = option.xAxis as { max?: number };
          for (const [labelX, , upperBound] of rows) {
            expect(labelX).toBeGreaterThan(upperBound);
            expect(labelX).toBeLessThan(xAxis.max!);
          }
        }
      }
    }
  });

  it("wires rey-and-finn-apothecary as a featured deep-dive case study while keeping Home at 6 featured rows", () => {
    const project = getProjectBySlug("rey-and-finn-apothecary");
    expect(project).toBeDefined();
    expect(project?.featured).toBe(true);
    expect(project?.liveAppPath).toBe("/apps/rey-and-finn-apothecary/");
    expect(project?.interactiveWidget).toBe("apothecary");

    expect(ALL_PROJECTS.length).toBeGreaterThanOrEqual(8);
    expect(FEATURED_PROJECTS).toHaveLength(6);
    expect(getProjectBySlug("prfc-outreach")?.featured).toBe(false);
  });

  it("separates the WAL concurrency master-detail proof from the dedicated dispensary preview card", () => {
    const source = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "ApothecaryExplorer.tsx"),
      "utf8",
    );

    // Every WAL stress scenario must define visual outcome segments and a plain business guard.
    for (const scenario of APOTHECARY_DATA.walStressScenarios) {
      expect(source, `Missing scenario presentation metadata for ${scenario.id}`).toContain(
        `${scenario.id}:`,
      );
    }

    expect(source).toContain("Business Guard");
    expect(source).toContain("SQLite Mechanism");

    // The static shop floor figure must live in its own section after the WAL concurrency section.
    const walSectionStart = source.indexOf("SQLite WAL Concurrency Harness");
    const figureIndex = source.indexOf("/images/apothecary-shop-floor.png");
    expect(walSectionStart).toBeGreaterThan(-1);
    expect(figureIndex).toBeGreaterThan(walSectionStart);
    const betweenWalAndFigure = source.slice(walSectionStart, figureIndex);
    expect(betweenWalAndFigure).toContain("</section>");
    expect(betweenWalAndFigure).toContain("<section");
  });
});
