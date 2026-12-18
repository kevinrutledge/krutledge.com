/**
 * Pure domain logic for the drive-fleet-reliability interactive ECOD budget
 * and Backblaze retirement-hazard explorer.
 */

import rawFleetData from "../../../public/data/fleet.json";
import {
  FleetShowcaseSchema,
  type FleetBudgetPoint,
  type FleetShowcase,
} from "@/contracts/showcase";

/** Validated held-out Backblaze evaluation artifact exported from drive-fleet-reliability. */
export const FLEET_DATA: FleetShowcase = FleetShowcaseSchema.parse(rawFleetData);

export type FleetBudgetPercent = 0.1 | 0.5 | 1.0;

export interface BudgetComparisonSummary {
  budgetPercent: FleetBudgetPercent;
  label: string;
  checkpointsInspected: number;
  ecodRecallPct: number;
  ecodCiLowPct: number;
  ecodCiHighPct: number;
  sumRecallPct: number;
  sumCiLowPct: number;
  sumCiHighPct: number;
  liftPercentagePoints: number;
  relativeMultiplier: number;
  intervalsNonOverlapping: boolean;
}

export type DriveHardwareFamily =
  | "Seagate 10-16 TB"
  | "Seagate 8/24 TB"
  | "HGST"
  | "Toshiba"
  | "WDC";

export interface FleetClusterPoint {
  model: string;
  family: DriveHardwareFamily;
  rows: number;
  failures: number;
  ecodCaught: number;
  sumCaught: number;
  ecodRecallPct: number;
  sumRecallPct: number;
  liftPercentagePoints: number;
}

export interface ModelLiftRow {
  model: string;
  failures: number;
  ecodCaught: number;
  sumCaught: number;
  ecodRecallPct: number;
  sumRecallPct: number;
  liftPercentagePoints: number;
}

function budgetIndexForPercent(budgetPercent: FleetBudgetPercent): 0 | 1 | 2 {
  if (budgetPercent === 0.1) {
    return 0;
  }
  if (budgetPercent === 0.5) {
    return 1;
  }
  return 2;
}

function findBudgetPoint(
  budgetPercent: FleetBudgetPercent,
  data: FleetShowcase,
): FleetBudgetPoint {
  const match = data.budgets.find(
    (item) => Math.abs(item.budgetPercent - budgetPercent) < 0.01,
  );
  if (!match) {
    throw new Error(`Budget ${budgetPercent}% not found in fleet showcase data.`);
  }
  return match;
}

/**
 * Summarize ECOD vs counter-sum recall, Wilson 95% intervals, and lift at a chosen review budget.
 */
export function getBudgetSummary(
  budgetPercent: FleetBudgetPercent,
  data: FleetShowcase = FLEET_DATA,
): BudgetComparisonSummary {
  const point = findBudgetPoint(budgetPercent, data);
  const ecodRecallPct = point.ecodRecall * 100;
  const sumRecallPct = point.sumRecall * 100;

  return {
    budgetPercent,
    label: point.label,
    checkpointsInspected: point.checkpointsInspected,
    ecodRecallPct,
    ecodCiLowPct: point.ecodCiLow * 100,
    ecodCiHighPct: point.ecodCiHigh * 100,
    sumRecallPct,
    sumCiLowPct: point.sumCiLow * 100,
    sumCiHighPct: point.sumCiHigh * 100,
    liftPercentagePoints: ecodRecallPct - sumRecallPct,
    relativeMultiplier: sumRecallPct > 0 ? ecodRecallPct / sumRecallPct : 1,
    intervalsNonOverlapping: point.ecodCiLow > point.sumCiHigh,
  };
}

/**
 * Rank individual drive models by ECOD recall gain over the SMART counter sum
 * at the selected monthly inspection budget (filtering to models with >= 50 failures
 * so percentages reflect substantial sample volume).
 */
export function rankTopModelLifts(
  budgetPercent: FleetBudgetPercent,
  data: FleetShowcase = FLEET_DATA,
  limit: number = 8,
): ModelLiftRow[] {
  const idx = budgetIndexForPercent(budgetPercent);
  const rows: ModelLiftRow[] = [];

  for (const item of data.byModel) {
    if (item.failures < 50) {
      continue;
    }
    const ecodCaught = item.ecodCaughtAt[idx];
    const sumCaught = item.sumCaughtAt[idx];
    const ecodRecallPct = (ecodCaught / item.failures) * 100;
    const sumRecallPct = (sumCaught / item.failures) * 100;
    rows.push({
      model: item.model,
      failures: item.failures,
      ecodCaught,
      sumCaught,
      ecodRecallPct,
      sumRecallPct,
      liftPercentagePoints: ecodRecallPct - sumRecallPct,
    });
  }

  rows.sort((left, right) => right.liftPercentagePoints - left.liftPercentagePoints);
  return rows.slice(0, limit);
}

/**
 * Group each Backblaze drive model into its hardware vendor / capacity family.
 * Separating Seagate 10-16 TB enterprise drives from older 8 TB and newer 24 TB
 * models reflects the distinct SMART telemetry behavior observed on the held-out year.
 */
export function classifyDriveFamily(model: string): DriveHardwareFamily {
  if (/^ST1[0246]000/.test(model)) {
    return "Seagate 10-16 TB";
  }
  if (model.startsWith("ST")) {
    return "Seagate 8/24 TB";
  }
  if (model.startsWith("TOSHIBA")) {
    return "Toshiba";
  }
  if (model.startsWith("HGST")) {
    return "HGST";
  }
  return "WDC";
}

/**
 * Build the 23-model (Counter-Sum Recall, ECOD Recall) cluster scatter dataset
 * at a chosen monthly review budget.
 */
export function buildFleetClusterPoints(
  budgetPercent: FleetBudgetPercent,
  data: FleetShowcase = FLEET_DATA,
): FleetClusterPoint[] {
  const idx = budgetIndexForPercent(budgetPercent);
  return data.byModel.map((item) => {
    const ecodCaught = item.ecodCaughtAt[idx];
    const sumCaught = item.sumCaughtAt[idx];
    const ecodRecallPct = item.failures > 0 ? (ecodCaught / item.failures) * 100 : 0;
    const sumRecallPct = item.failures > 0 ? (sumCaught / item.failures) * 100 : 0;
    return {
      model: item.model,
      family: classifyDriveFamily(item.model),
      rows: item.rows,
      failures: item.failures,
      ecodCaught,
      sumCaught,
      ecodRecallPct,
      sumRecallPct,
      liftPercentagePoints: ecodRecallPct - sumRecallPct,
    };
  });
}
