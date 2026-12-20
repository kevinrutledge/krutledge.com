/**
 * Pure domain logic for the rey-and-finn-apothecary 4-season online adaptation
 * and SQLite WAL concurrency explorer.
 */

import rawApothecaryData from "../../../public/data/apothecary.json";
import {
  ApothecaryShowcaseSchema,
  type ApothecaryPolicyResult,
  type ApothecaryShowcase,
} from "@/contracts/showcase";

/** Validated 5-seed benchmark and WAL stress artifact exported from rey-and-finn-apothecary. */
export const APOTHECARY_DATA: ApothecaryShowcase =
  ApothecaryShowcaseSchema.parse(rawApothecaryData);

export type ApothecaryMetricView = "gold" | "l1" | "discovery" | "trajectory";

export interface ApothecaryPolicySummary {
  champion: ApothecaryPolicyResult;
  fastestDiscovery: ApothecaryPolicyResult;
  orBaseline: ApothecaryPolicyResult;
  staticLowerBound: ApothecaryPolicyResult;
  oracleUpperBound: ApothecaryPolicyResult;
  glmOverOrGoldGain: number;
  orOverStaticMultiplier: number;
}

/**
 * Summarize key nonoracle benchmark leaders and baselines from the committed 5-seed artifact.
 */
export function summarizeApothecaryBenchmark(
  data: ApothecaryShowcase = APOTHECARY_DATA,
): ApothecaryPolicySummary {
  const byId = new Map(data.policies.map((policy) => [policy.id, policy]));
  const champion = byId.get("classical_glm_ts");
  const fastestDiscovery = byId.get("neural_plastic");
  const orBaseline = byId.get("analytics_heuristic");
  const staticLowerBound = byId.get("static_heuristic");
  const oracleUpperBound = byId.get("seasonal_oracle");

  if (!champion || !fastestDiscovery || !orBaseline || !staticLowerBound || !oracleUpperBound) {
    throw new Error("Missing required baseline or leader policy in apothecary showcase artifact.");
  }

  return {
    champion,
    fastestDiscovery,
    orBaseline,
    staticLowerBound,
    oracleUpperBound,
    glmOverOrGoldGain: champion.endingGold - orBaseline.endingGold,
    orOverStaticMultiplier: orBaseline.endingGold / staticLowerBound.endingGold,
  };
}
