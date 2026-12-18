import { describe, expect, it } from "vitest";
import { FleetShowcaseSchema } from "@/contracts/showcase";
import {
  FLEET_DATA,
  buildFleetClusterPoints,
  classifyDriveFamily,
  getBudgetSummary,
  rankTopModelLifts,
} from "@/domains/fleet/model";

describe("drive-fleet-reliability domain model", () => {
  it("parses exported Backblaze ECOD and hazard metrics against FleetShowcaseSchema", () => {
    const parsed = FleetShowcaseSchema.parse(FLEET_DATA);
    expect(parsed.modelsEvaluated).toBe(23);
    expect(parsed.failuresWithin30Days).toBe(3363);
    expect(parsed.byModel).toHaveLength(23);
  });

  it("computes positive ECOD recall lift over counter sum at every review budget", () => {
    for (const budgetPct of [0.1, 0.5, 1.0] as const) {
      const summary = getBudgetSummary(budgetPct, FLEET_DATA);
      expect(summary.ecodRecallPct).toBeGreaterThan(summary.sumRecallPct);
      expect(summary.liftPercentagePoints).toBeGreaterThan(5);
      expect(summary.intervalsNonOverlapping).toBe(true);
    }
  });

  it("ranks drive models by ECOD recall lift at a selected inspection budget", () => {
    const topLifts = rankTopModelLifts(1.0, FLEET_DATA, 5);
    expect(topLifts).toHaveLength(5);
    expect(topLifts[0]!.ecodCaught).toBeGreaterThan(topLifts[0]!.sumCaught);
    expect(topLifts[0]!.liftPercentagePoints).toBeGreaterThanOrEqual(
      topLifts[1]!.liftPercentagePoints,
    );
  });

  it("maps all 23 held-out models into hardware families and confirms all >+5pp gains are Seagate 10-16TB", () => {
    const points = buildFleetClusterPoints(1.0, FLEET_DATA);
    expect(points).toHaveLength(23);

    const highLift = points.filter((pt) => pt.liftPercentagePoints > 5);
    expect(highLift).toHaveLength(7);
    expect(highLift.every((pt) => pt.family === "Seagate 10-16 TB")).toBe(true);

    const belowParity = points.filter((pt) => pt.liftPercentagePoints < -5);
    expect(belowParity).toHaveLength(3);
  });

  it("classifies all five hardware families, enforces failure thresholds, and guards edge cases", () => {
    expect(classifyDriveFamily("ST10000NM0086")).toBe("Seagate 10-16 TB");
    expect(classifyDriveFamily("ST12000NM0008")).toBe("Seagate 10-16 TB");
    expect(classifyDriveFamily("ST14000NM001G")).toBe("Seagate 10-16 TB");
    expect(classifyDriveFamily("ST16000NM001G")).toBe("Seagate 10-16 TB");
    expect(classifyDriveFamily("ST8000DM002")).toBe("Seagate 8/24 TB");
    expect(classifyDriveFamily("ST24000NM002H")).toBe("Seagate 8/24 TB");
    expect(classifyDriveFamily("TOSHIBA MG07ACA14TA")).toBe("Toshiba");
    expect(classifyDriveFamily("HGST HUH721212ALE604")).toBe("HGST");
    expect(classifyDriveFamily("WDC WUH721816ALE6L4")).toBe("WDC");
    expect(classifyDriveFamily("WUH721816ALE6L4")).toBe("WDC");

    for (const budget of [0.1, 0.5, 1.0] as const) {
      const ranked = rankTopModelLifts(budget, FLEET_DATA, 100);
      expect(ranked.every((row) => row.failures >= 50)).toBe(true);
      expect(buildFleetClusterPoints(budget, FLEET_DATA)).toHaveLength(23);
    }
    expect(rankTopModelLifts(1.0, FLEET_DATA, 0)).toEqual([]);

    for (const model of FLEET_DATA.byModel) {
      expect(model.ecodCaughtAt[0]).toBeLessThanOrEqual(model.ecodCaughtAt[1]);
      expect(model.ecodCaughtAt[1]).toBeLessThanOrEqual(model.ecodCaughtAt[2]);
      expect(model.ecodCaughtAt[2]).toBeLessThanOrEqual(model.failures);
    }

    expect(() =>
      getBudgetSummary(0.1, { ...FLEET_DATA, budgets: [] }),
    ).toThrow(/not found in fleet showcase data/);

    const zeroRecallSummary = getBudgetSummary(0.1, {
      ...FLEET_DATA,
      budgets: [{ ...FLEET_DATA.budgets[0]!, sumRecall: 0 }],
    });
    expect(zeroRecallSummary.relativeMultiplier).toBe(1);

    const zeroFailureCluster = buildFleetClusterPoints(1.0, {
      ...FLEET_DATA,
      byModel: [{ ...FLEET_DATA.byModel[0]!, failures: 0, ecodCaughtAt: [0, 0, 0], sumCaughtAt: [0, 0, 0] }],
    });
    expect(zeroFailureCluster[0]!.ecodRecallPct).toBe(0);
    expect(zeroFailureCluster[0]!.sumRecallPct).toBe(0);
  });
});
