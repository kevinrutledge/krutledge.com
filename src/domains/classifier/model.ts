/**
 * Pure domain logic for the job-posting-classifier interactive evaluation
 * and B-spline years-floor monotonicity explorer.
 */

import rawClassifierData from "../../../public/data/classifier.json";
import {
  ClassifierShowcaseSchema,
  type ClassifierShowcase,
  type YearsCurvePoint,
} from "@/contracts/showcase";

/**
 * Validated static artifact exported from job-posting-classifier docs/experiments.md.
 * Parsing at module load guarantees build-time failure if the JSON drifts from schema.
 */
export const CLASSIFIER_DATA: ClassifierShowcase = ClassifierShowcaseSchema.parse(rawClassifierData);

/**
 * Published body-term odds ratios from baselines.policy_logistic (docs/experiments.md):
 * senior terms reduce in-reach odds by 5x, graduate-degree requirements by 2.5x,
 * and explicit new-grad signals raise in-reach odds by ~4x.
 */
export const BODY_TERM_ODDS_RATIOS = {
  senior: 0.2,
  gradDegree: 0.4,
  newGrad: 4.06,
} as const;

/** Minimum positive log-odds rise treated as a monotonicity violation on higher years. */
const MONOTONICITY_TOLERANCE = 0.05;

export interface PolicyPostingInput {
  yearsRequired: number;
  hasSeniorTerms: boolean;
  hasGradDegreeTerms: boolean;
  hasNewGradTerms: boolean;
}

export interface PolicyEvaluation {
  baseSplineLogOdds: number;
  logOdds: number;
  inReachProbability: number;
  inReach: boolean;
  activeDrivers: string[];
}

export interface ModelLiftSummary {
  split: "test" | "temporal";
  bundleF1: number;
  tfidfF1: number;
  titleRuleF1: number;
  liftOverTfidf: number;
  liftOverTitleRule: number;
}

export interface MonotonicityViolation {
  fromYears: number;
  toYears: number;
  logOddsRise: number;
  explanation: string;
}

/**
 * Convert log-odds into a probability in (0, 1).
 */
export function logisticSigmoid(logOdds: number): number {
  return 1 / (1 + Math.exp(-logOdds));
}

/**
 * Interpolate the fitted B-spline years-of-experience log-odds curve at any year count.
 *
 * Example:
 *   interpolateYearsLogOdds(CLASSIFIER_DATA.yearsCurve, 5) // 2.198
 *   interpolateYearsLogOdds(CLASSIFIER_DATA.yearsCurve, 6) // 0.949
 */
export function interpolateYearsLogOdds(curve: readonly YearsCurvePoint[], years: number): number {
  if (curve.length === 0) {
    throw new Error("Years curve must contain at least one point.");
  }
  if (!Number.isFinite(years)) {
    throw new Error("Years required must be a finite number.");
  }

  const first = curve[0]!;
  const last = curve[curve.length - 1]!;
  if (years <= first.years) {
    return first.logOdds;
  }
  if (years >= last.years) {
    return last.logOdds;
  }

  for (let i = 0; i < curve.length - 1; i += 1) {
    const left = curve[i]!;
    const right = curve[i + 1]!;
    if (years >= left.years && years <= right.years) {
      const span = right.years - left.years;
      const fraction = span === 0 ? 0 : (years - left.years) / span;
      return left.logOdds + fraction * (right.logOdds - left.logOdds);
    }
  }

  return last.logOdds;
}

/**
 * Evaluate a synthetic job posting under the fitted policy-logistic model.
 *
 * Combines the years-required spline log-odds with multiplicative body-term odds ratios
 * and returns both the probability and plain-English driver explanations.
 */
export function evaluatePolicyPosting(
  input: PolicyPostingInput,
  data: ClassifierShowcase = CLASSIFIER_DATA,
): PolicyEvaluation {
  const baseSplineLogOdds = interpolateYearsLogOdds(data.yearsCurve, input.yearsRequired);
  let totalLogOdds = baseSplineLogOdds;
  const activeDrivers: string[] = [
    `${input.yearsRequired} yr floor sets base log-odds to ${baseSplineLogOdds.toFixed(2)}`,
  ];

  if (input.hasSeniorTerms) {
    const delta = Math.log(BODY_TERM_ODDS_RATIOS.senior);
    totalLogOdds += delta;
    activeDrivers.push(`Senior body terms (${BODY_TERM_ODDS_RATIOS.senior}x odds, ${delta.toFixed(2)})`);
  }

  if (input.hasGradDegreeTerms) {
    const delta = Math.log(BODY_TERM_ODDS_RATIOS.gradDegree);
    totalLogOdds += delta;
    activeDrivers.push(`MS/PhD requirement (${BODY_TERM_ODDS_RATIOS.gradDegree}x odds, ${delta.toFixed(2)})`);
  }

  if (input.hasNewGradTerms) {
    const delta = Math.log(BODY_TERM_ODDS_RATIOS.newGrad);
    totalLogOdds += delta;
    activeDrivers.push(`New-grad signal (${BODY_TERM_ODDS_RATIOS.newGrad}x odds, +${delta.toFixed(2)})`);
  }

  const inReachProbability = logisticSigmoid(totalLogOdds);

  return {
    baseSplineLogOdds,
    logOdds: totalLogOdds,
    inReachProbability,
    inReach: inReachProbability >= 0.5,
    activeDrivers,
  };
}

/**
 * Compute F1 lift of the served ONNX bundle over TF-IDF and title-rule baselines.
 */
export function summarizeModelLift(
  data: ClassifierShowcase,
  split: "test" | "temporal",
): ModelLiftSummary {
  const bundle = data.models.find((model) => model.id === "served-bundle");
  const tfidf = data.models.find((model) => model.id === "tfidf-logistic");
  const titleRule = data.models.find((model) => model.id === "title-rule");

  if (!bundle || !tfidf || !titleRule) {
    throw new Error("Classifier artifact is missing required benchmark model rows.");
  }

  const bundleF1 = split === "test" ? bundle.testF1 : bundle.temporalF1;
  const tfidfF1 = split === "test" ? tfidf.testF1 : tfidf.temporalF1;
  const titleRuleF1 = split === "test" ? titleRule.testF1 : titleRule.temporalF1;

  return {
    split,
    bundleF1,
    tfidfF1,
    titleRuleF1,
    liftOverTfidf: bundleF1 - tfidfF1,
    liftOverTitleRule: bundleF1 - titleRuleF1,
  };
}

/**
 * Identify documented intervals (0-to-2 and 9-to-12 years) where higher required
 * years unexpectedly raise in-reach log-odds beyond MONOTONICITY_TOLERANCE.
 */
export function findMonotonicityViolations(
  curve: readonly YearsCurvePoint[],
): MonotonicityViolation[] {
  const violations: MonotonicityViolation[] = [];
  const auditedWindows: Array<{ from: number; to: number; explanation: string }> = [
    {
      from: 0,
      to: 2,
      explanation: "Reference group at 0 years includes out-of-reach MS/PhD new-grad roles.",
    },
    {
      from: 9,
      to: 12,
      explanation: "Driven by 2 of 35 postings stating 11-15 years mislabeled in-reach by the teacher LLM.",
    },
  ];

  for (const window of auditedWindows) {
    const startPoint = curve.find((point) => point.years === window.from);
    const endPoint = curve.find((point) => point.years === window.to);
    if (!startPoint || !endPoint) {
      continue;
    }

    const rise = endPoint.logOdds - startPoint.logOdds;
    if (rise > MONOTONICITY_TOLERANCE) {
      violations.push({
        fromYears: window.from,
        toYears: window.to,
        logOddsRise: rise,
        explanation: window.explanation,
      });
    }
  }

  return violations;
}
