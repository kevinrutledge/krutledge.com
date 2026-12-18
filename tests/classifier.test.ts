import { describe, expect, it } from "vitest";
import {
  BODY_TERM_ODDS_RATIOS,
  CLASSIFIER_DATA,
  evaluatePolicyPosting,
  findMonotonicityViolations,
  interpolateYearsLogOdds,
  logisticSigmoid,
  summarizeModelLift,
} from "@/domains/classifier/model";

describe("job-posting-classifier domain model", () => {
  it("reproduces committed hard-row F1 lift over the TF-IDF baseline", () => {
    const testLift = summarizeModelLift(CLASSIFIER_DATA, "test");
    const temporalLift = summarizeModelLift(CLASSIFIER_DATA, "temporal");

    expect(testLift.bundleF1).toBeCloseTo(0.955, 3);
    expect(testLift.liftOverTfidf).toBeCloseTo(0.064, 3);
    expect(temporalLift.bundleF1).toBeCloseTo(0.95, 3);
    expect(temporalLift.liftOverTfidf).toBeCloseTo(0.062, 3);
  });

  it("applies exact 5-to-6 year log-odds drop and body-term odds ratios", () => {
    const atFiveYears = evaluatePolicyPosting({
      yearsRequired: 5,
      hasSeniorTerms: false,
      hasGradDegreeTerms: false,
      hasNewGradTerms: false,
    });
    const atSixYears = evaluatePolicyPosting({
      yearsRequired: 6,
      hasSeniorTerms: false,
      hasGradDegreeTerms: false,
      hasNewGradTerms: false,
    });

    // Point estimate from saved policy_logistic.joblib is -1.249 (bootstrap median -1.23).
    expect(atSixYears.logOdds - atFiveYears.logOdds).toBeCloseTo(-1.249, 2);

    const withSenior = evaluatePolicyPosting({
      yearsRequired: 3,
      hasSeniorTerms: true,
      hasGradDegreeTerms: false,
      hasNewGradTerms: false,
    });
    const baseline = evaluatePolicyPosting({
      yearsRequired: 3,
      hasSeniorTerms: false,
      hasGradDegreeTerms: false,
      hasNewGradTerms: false,
    });

    expect(Math.exp(withSenior.logOdds - baseline.logOdds)).toBeCloseTo(BODY_TERM_ODDS_RATIOS.senior, 2);
  });

  it("flags both documented monotonicity windows and respects tolerance boundaries", () => {
    const violations = findMonotonicityViolations(CLASSIFIER_DATA.yearsCurve);
    expect(violations.some((item) => item.fromYears === 0 && item.toYears === 2)).toBe(true);
    expect(violations.some((item) => item.fromYears === 9 && item.toYears === 12)).toBe(true);

    const monotoneCurve = [
      { years: 0, logOdds: 3.0 },
      { years: 2, logOdds: 2.5 },
      { years: 9, logOdds: -1.0 },
      { years: 12, logOdds: -0.96 }, // rise = +0.04 (within tolerance, not flagged)
    ];
    expect(findMonotonicityViolations(monotoneCurve)).toEqual([]);
  });

  it("handles sigmoid, spline interpolation boundaries, NaN guards, all body flags, and error paths", () => {
    expect(logisticSigmoid(0)).toBeCloseTo(0.5, 6);
    expect(logisticSigmoid(-2) + logisticSigmoid(2)).toBeCloseTo(1, 6);
    expect(Number.isFinite(logisticSigmoid(50))).toBe(true);
    expect(Number.isFinite(logisticSigmoid(-50))).toBe(true);

    const curve = CLASSIFIER_DATA.yearsCurve;
    expect(() => interpolateYearsLogOdds([], 3)).toThrow(/at least one point/);
    expect(() => interpolateYearsLogOdds(curve, Number.NaN)).toThrow(/finite number/);
    expect(interpolateYearsLogOdds(curve, -2)).toBe(curve[0]!.logOdds);
    expect(interpolateYearsLogOdds(curve, 20)).toBe(curve[curve.length - 1]!.logOdds);
    const knot5 = interpolateYearsLogOdds(curve, 5);
    const knot6 = interpolateYearsLogOdds(curve, 6);
    expect(interpolateYearsLogOdds(curve, 5.5)).toBeCloseTo((knot5 + knot6) / 2, 6);

    const base = evaluatePolicyPosting({
      yearsRequired: 4,
      hasSeniorTerms: false,
      hasGradDegreeTerms: false,
      hasNewGradTerms: false,
    });
    const withGrad = evaluatePolicyPosting({
      yearsRequired: 4,
      hasSeniorTerms: false,
      hasGradDegreeTerms: true,
      hasNewGradTerms: false,
    });
    const withNewGrad = evaluatePolicyPosting({
      yearsRequired: 4,
      hasSeniorTerms: false,
      hasGradDegreeTerms: false,
      hasNewGradTerms: true,
    });
    const withAll = evaluatePolicyPosting({
      yearsRequired: 4,
      hasSeniorTerms: true,
      hasGradDegreeTerms: true,
      hasNewGradTerms: true,
    });

    expect(Math.exp(withGrad.logOdds - base.logOdds)).toBeCloseTo(BODY_TERM_ODDS_RATIOS.gradDegree, 4);
    expect(Math.exp(withNewGrad.logOdds - base.logOdds)).toBeCloseTo(BODY_TERM_ODDS_RATIOS.newGrad, 4);
    expect(withAll.activeDrivers).toHaveLength(4);
    expect(withAll.inReach).toBe(withAll.logOdds >= 0);

    const testLift = summarizeModelLift(CLASSIFIER_DATA, "test");
    expect(testLift.liftOverTitleRule).toBeCloseTo(0.09, 3);
    expect(() =>
      summarizeModelLift({ ...CLASSIFIER_DATA, models: [] }, "test"),
    ).toThrow(/missing required benchmark model rows/);
  });
});
