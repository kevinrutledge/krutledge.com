/**
 * Pure domain logic for the agent-patch-features SWE-bench evaluation explorer.
 * Enforces the pre-committed bootstrap rule from docs/comparison.md: a feature
 * table improves over churn only if the lower bound of its 95% paired bootstrap
 * difference clears zero.
 */

import rawPatchEvalData from "../../../public/data/patch-eval.json";
import {
  PatchEvalShowcaseSchema,
  type PatchEvalShowcase,
  type PatchModelResult,
  type PatchSplitKey,
} from "@/contracts/showcase";

export const PATCH_EVAL_DATA: PatchEvalShowcase = PatchEvalShowcaseSchema.parse(rawPatchEvalData);

export const PATCH_SPLIT_LABELS: Record<PatchSplitKey, { title: string; meaning: string }> = {
  grouped: {
    title: "Issue-Grouped (5x5 CV)",
    meaning: "Up to 3 patches of the same GitHub issue never appear on both sides of a fold.",
  },
  repo: {
    title: "Leave One Repo Out (12 folds)",
    meaning: "Tests whether features generalize to completely unseen repositories.",
  },
  agent: {
    title: "Leave One Agent Out (3 folds)",
    meaning: "Tests whether features transfer to patches written by an unseen coding agent.",
  },
  check68: {
    title: "68-Positive Sensitivity Check",
    meaning: "Retains all 877 patches including the 6 quarantined stale positives.",
  },
};

export interface SplitRuleAudit {
  split: PatchSplitKey;
  churnAp: number;
  churnMultiplierOverChance: number;
  passedModels: PatchModelResult[];
  significantlyWorseModels: PatchModelResult[];
}

/**
 * Evaluate all feature models on a chosen holdout split against the pre-committed
 * paired bootstrap rule over churn alone.
 */
export function evaluateSplitAgainstPreCommittedRule(
  split: PatchSplitKey,
  data: PatchEvalShowcase = PATCH_EVAL_DATA,
): SplitRuleAudit {
  const churn = data.models.find((model) => model.id === "churn");
  if (!churn) {
    throw new Error("Patch evaluation data must include the churn baseline.");
  }

  const churnSplit = churn.splits[split];
  if (!churnSplit) {
    throw new Error(`Missing split ${split} on churn baseline.`);
  }

  const passedModels: PatchModelResult[] = [];
  const significantlyWorseModels: PatchModelResult[] = [];

  for (const model of data.models) {
    if (model.id === "churn") {
      continue;
    }
    const stats = model.splits[split];
    if (!stats || stats.diffLow === null || stats.diffHigh === null) {
      continue;
    }
    if (stats.diffLow > 0) {
      passedModels.push(model);
    } else if (stats.diffHigh < 0) {
      significantlyWorseModels.push(model);
    }
  }

  return {
    split,
    churnAp: churnSplit.ap,
    churnMultiplierOverChance: churnSplit.ap / data.baseRate,
    passedModels,
    significantlyWorseModels,
  };
}
