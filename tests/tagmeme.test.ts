import { describe, expect, it } from "vitest";
import {
  TAGMEME_DATA,
  analyzeDraftAgainstProfile,
  extractBrowserFeatures,
} from "@/domains/tagmeme/analyzer";

describe("browser-native tagmeme stylometric analyzer", () => {
  it("extracts punctuation, nominalizations, and concrete anchors with 1-based sentence indices", () => {
    const sample =
      "There is a clear transformation — orchestration improves scalability; however, validation adds latency: each shard uses 512 MB, which slows restarts. " +
      "Because `Redis` evicts cold keys, the worker falls back to PostgreSQL 16.";

    const report = extractBrowserFeatures(sample);

    expect(report.sentenceCount).toBe(2);
    expect(report.values.em_dash_rate).toBeGreaterThan(0);
    expect(report.values.semicolon_rate).toBeGreaterThan(0);
    expect(report.values.expletive_opener_rate).toBeCloseTo(0.5, 4);
    expect(report.values.trailing_which_rate).toBeCloseTo(0.5, 4);
    expect(report.values.concrete_referent_rate).toBeGreaterThan(0);
    expect(report.locations.expletive_opener_rate).toContain(1);
    expect(report.locations.trailing_which_rate).toContain(1);
  });

  it("ranks concrete technical prose strictly above machine-style contrast prose", () => {
    const targetPreset = TAGMEME_DATA.presets.find((preset) => preset.id === "target");
    const contrastPreset = TAGMEME_DATA.presets.find((preset) => preset.id === "contrast");
    if (!targetPreset || !contrastPreset) {
      throw new Error("Expected target and contrast presets in TAGMEME_DATA");
    }

    const targetScore = analyzeDraftAgainstProfile(targetPreset.text, TAGMEME_DATA);
    const contrastScore = analyzeDraftAgainstProfile(contrastPreset.text, TAGMEME_DATA);

    expect(targetScore.axisPosition).toBeGreaterThan(contrastScore.axisPosition + 0.5);
    expect(targetScore.burrowsDelta).toBeLessThan(contrastScore.burrowsDelta);
  });

  it("flags surface_only edits and variance_collapsed drafts deterministically", () => {
    const contrastPreset = TAGMEME_DATA.presets.find((preset) => preset.id === "contrast");
    const surfacePreset = TAGMEME_DATA.presets.find((preset) => preset.id === "surface-only");
    if (!contrastPreset || !surfacePreset) {
      throw new Error("Expected contrast and surface-only presets");
    }

    const surfaceScore = analyzeDraftAgainstProfile(surfacePreset.text, TAGMEME_DATA, contrastPreset.text);
    const surfaceWarning = surfaceScore.warnings.find((warning) => warning.code === "surface_only");
    expect(surfaceWarning).toBeDefined();
    expect(surfaceWarning?.evidence).toContain("%");
    expect(surfaceWarning?.evidence).toContain("flags");
    expect(surfaceScore.deviations.every((item) => item.awayZ > 0 && item.awayZ < 20)).toBe(true);

    const uniformDraft =
      "The worker reads one queue item now. " +
      "The worker writes one clean log line. " +
      "The worker sends one short reply back. " +
      "The worker closes one open socket fast. " +
      "The worker checks one local timer next.";
    const uniformScore = analyzeDraftAgainstProfile(uniformDraft, TAGMEME_DATA);
    const uniformCodes = uniformScore.warnings.map((warning) => warning.code);
    expect(uniformCodes).toContain("variance_collapsed");
  });

  it("handles empty/punctuation drafts, concrete noun exclusions, all four referee warnings, and degenerate profiles", () => {
    for (const emptyInput of ["", "   \n\n\t ", "--- ;;; ..."]) {
      const extracted = extractBrowserFeatures(emptyInput);
      expect(extracted.wordCount).toBe(0);
      expect(extracted.sentenceCount).toBe(0);
      const scored = analyzeDraftAgainstProfile(emptyInput, TAGMEME_DATA);
      expect(Number.isFinite(scored.axisPosition)).toBe(true);
      expect(Number.isFinite(scored.burrowsDelta)).toBe(true);
      expect(Number.isFinite(scored.cosineDelta)).toBe(true);
    }

    const excludedNouns = extractBrowserFeatures(
      "The document updates the environment version reference.",
    );
    expect(excludedNouns.values.nominalization_rate).toBe(0);

    const pluralNominalizations = extractBrowserFeatures(
      "Transformations and optimizations slowed deployments.",
    );
    expect(pluralNominalizations.values.nominalization_rate).toBeGreaterThan(0);

    // 3 identical-length sentences stay below the >= 4 sentence variance_collapsed threshold.
    const threeUniform =
      "The worker reads one queue item now. " +
      "The worker writes one clean log line. " +
      "The worker sends one short reply back.";
    expect(
      analyzeDraftAgainstProfile(threeUniform, TAGMEME_DATA).warnings.map((w) => w.code),
    ).not.toContain("variance_collapsed");

    // Unchanged contrast draft triggers insufficient_change.
    const contrastPreset = TAGMEME_DATA.presets.find((p) => p.id === "contrast")!;
    const unchanged = analyzeDraftAgainstProfile(
      contrastPreset.text,
      TAGMEME_DATA,
      contrastPreset.text,
    );
    expect(unchanged.warnings.map((w) => w.code)).toContain("insufficient_change");

    // Synthetic tight profile triggers over_corrected when axisPosition > 1.75.
    const degenerateProfile = {
      ...TAGMEME_DATA,
      featureStats: TAGMEME_DATA.featureStats.map((stat) => ({
        ...stat,
        pooledStd: 0,
        contrastMean: stat.targetMean,
      })),
    };
    const degScore = analyzeDraftAgainstProfile("Short test sentence.", degenerateProfile);
    expect(degScore.axisPosition).toBe(0.5);
    expect(Number.isFinite(degScore.cosineDelta)).toBe(true);

    const overCorrectedProfile = {
      ...TAGMEME_DATA,
      featureStats: TAGMEME_DATA.featureStats.map((stat) =>
        stat.name === "concrete_referent_rate"
          ? { ...stat, pooledMean: 1, pooledStd: 1, contrastMean: 0, targetMean: 2 }
          : { ...stat, pooledStd: 0, contrastMean: stat.targetMean },
      ),
    };
    const overDraft = "`Redis` 16 `SQLite` 32 `ONNX` 64 `CUDA` 128 `Paxos` 256 `Raft` 512.";
    expect(
      analyzeDraftAgainstProfile(overDraft, overCorrectedProfile).warnings.map((w) => w.code),
    ).toContain("over_corrected");
  });
});
