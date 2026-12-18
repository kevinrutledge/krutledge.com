import { describe, expect, it } from "vitest";
import { PatchEvalShowcaseSchema, PatchSplitKeySchema } from "@/contracts/showcase";
import {
  PATCH_EVAL_DATA,
  PATCH_SPLIT_LABELS,
  evaluateSplitAgainstPreCommittedRule,
} from "@/domains/patch-eval/model";

describe("agent-patch-features evaluation domain", () => {
  it("parses committed docs/comparison.md measurements against PatchEvalShowcaseSchema", () => {
    const parsed = PatchEvalShowcaseSchema.parse(PATCH_EVAL_DATA);
    expect(parsed.totalPatches).toBe(877);
    expect(parsed.cleanPatches).toBe(871);
    expect(parsed.wrongCleanPatches).toBe(62);
  });

  it("enforces the pre-committed rule that lower 95% paired CI must clear zero", () => {
    const grouped = evaluateSplitAgainstPreCommittedRule("grouped", PATCH_EVAL_DATA);
    expect(grouped.churnMultiplierOverChance).toBeCloseTo(2.0, 1);
    expect(grouped.passedModels).toHaveLength(0);
    expect(grouped.significantlyWorseModels.map((item) => item.id)).toContain("shape");

    const agent = evaluateSplitAgainstPreCommittedRule("agent", PATCH_EVAL_DATA);
    expect(agent.passedModels.map((item) => item.id)).toEqual(["churn-all"]);

    const repo = evaluateSplitAgainstPreCommittedRule("repo", PATCH_EVAL_DATA);
    expect(repo.passedModels).toHaveLength(0);
    expect(repo.significantlyWorseModels).toHaveLength(0);

    const check68 = evaluateSplitAgainstPreCommittedRule("check68", PATCH_EVAL_DATA);
    expect(check68.passedModels).toHaveLength(0);
    expect(check68.significantlyWorseModels.map((item) => item.id)).toContain("shape");
  });

  it("covers all split labels, strict zero boundaries, null skips, and missing-baseline throws", () => {
    for (const key of PatchSplitKeySchema.options) {
      expect(PATCH_SPLIT_LABELS[key].title.length).toBeGreaterThan(3);
      expect(PATCH_SPLIT_LABELS[key].meaning.length).toBeGreaterThan(10);
    }

    const boundaryData = {
      ...PATCH_EVAL_DATA,
      models: [
        PATCH_EVAL_DATA.models.find((m) => m.id === "churn")!,
        {
          id: "zero-low",
          name: "Zero Low",
          featureCount: 1,
          shortMeaning: "At exact zero lower bound",
          splits: {
            grouped: { ap: 0.15, apLow: 0.1, apHigh: 0.2, diffVsChurn: 0.02, diffLow: 0, diffHigh: 0.04 },
            repo: { ap: 0.15, apLow: 0.1, apHigh: 0.2, diffVsChurn: null, diffLow: null, diffHigh: null },
            agent: { ap: 0.15, apLow: 0.1, apHigh: 0.2, diffVsChurn: 0.02, diffLow: 0.001, diffHigh: 0.04 },
            check68: { ap: 0.15, apLow: 0.1, apHigh: 0.2, diffVsChurn: -0.02, diffLow: -0.04, diffHigh: 0 },
          },
        },
      ],
    };

    expect(evaluateSplitAgainstPreCommittedRule("grouped", boundaryData).passedModels).toHaveLength(0);
    expect(evaluateSplitAgainstPreCommittedRule("repo", boundaryData).passedModels).toHaveLength(0);
    expect(evaluateSplitAgainstPreCommittedRule("agent", boundaryData).passedModels).toHaveLength(1);
    expect(
      evaluateSplitAgainstPreCommittedRule("check68", boundaryData).significantlyWorseModels,
    ).toHaveLength(0);

    expect(() =>
      evaluateSplitAgainstPreCommittedRule("grouped", { ...PATCH_EVAL_DATA, models: [] }),
    ).toThrow(/churn baseline/);
  });
});
