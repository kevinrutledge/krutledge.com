/**
 * Browser-native deterministic stylometric analyzer mirroring tagmeme's math:
 * pooled z-score standardization, Burrows's Delta, Cosine Delta, directional
 * contrast axis projection, foregrounded away-from-target deviations, and
 * anti-gaming referee warnings with zero LLM calls.
 */

import rawTagmemeData from "../../../public/data/tagmeme.json";
import {
  TagmemeShowcaseSchema,
  type TagmemeFeatureStat,
  type TagmemeShowcase,
} from "@/contracts/showcase";

export const TAGMEME_DATA: TagmemeShowcase = TagmemeShowcaseSchema.parse(rawTagmemeData);

/** Normalization scale expressing counts per 100 words. */
const RATE_PER_WORDS = 100;

/** Floor guarding z-score and cosine denominators against division by zero. */
const ZERO_FLOOR = 1e-9;

/** Minimum |Cohen's d| required before foregrounding a feature deviation. */
const EFFECT_THRESHOLD = 0.5;

/** Minimum away-from-target z-score delta before reporting a deviation. */
const MIN_AWAY_Z = 0.5;

/** Minimum sentences needed before checking sentence-length variance collapse. */
const MIN_SENTENCES_FOR_VARIANCE = 4;

/** Draft-to-target sentence length SD ratio below which cadence reads uniform. */
const VARIANCE_COLLAPSE_RATIO = 0.45;

/** Minimum word length for suffix-based Latinate nominalization matching. */
const MIN_NOMINALIZATION_LENGTH = 7;

/** Thresholds for surface-only edit and minimal-change referee checks. */
const SURFACE_IMPROVEMENT_MIN = 0.25;
const STRUCTURAL_IMPROVEMENT_MIN = 0.1;
const INSUFFICIENT_CHANGE_L2 = 0.2;
const OVER_CORRECTION_AXIS_LIMIT = 1.75;

const NOMINALIZATION_SUFFIXES = [
  "tion",
  "sion",
  "ment",
  "ness",
  "ity",
  "ance",
  "ence",
  "ship",
  "ism",
] as const;

const CONCRETE_NOUN_EXCLUSIONS = new Set([
  "document",
  "element",
  "environment",
  "fragment",
  "instance",
  "moment",
  "namespace",
  "reference",
  "section",
  "segment",
  "sentence",
  "sequence",
  "station",
  "version",
]);

const LOGICAL_CONNECTIVES = new Set([
  "although",
  "because",
  "consequently",
  "furthermore",
  "hence",
  "however",
  "instead",
  "moreover",
  "nevertheless",
  "nonetheless",
  "otherwise",
  "since",
  "therefore",
  "though",
  "thus",
  "unless",
  "whereas",
  "while",
  "yet",
]);

const EXPLETIVE_OPENER_PATTERN = /^(?:there|it)\s+(?:is|are|was|were|has\s+been|have\s+been|will\s+be)\b/i;
const TRAILING_WHICH_PATTERN = /,\s+which\b/i;
const EM_DASH_PATTERN = /—|--/g;
const INLINE_CODE_PATTERN = /`[^`\n]+`/g;
const NUMBER_OR_UNIT_PATTERN = /\b\d+(?:\.\d+)?(?:%|ms|mb|gb|kb|tb|x|s)?\b/gi;
const PROPER_TOOL_PATTERN = /\b(?:[A-Z][a-z]+[A-Z][A-Za-z0-9]*|PostgreSQL|RabbitMQ|Redis|Kubernetes|DuckDB|FastAPI|PyTorch|ONNX|Varnish|Envoy|SQLite|NixOS|React|TypeScript|Python)\b/g;

export interface BrowserFeatureReport {
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
  sentences: string[];
  values: Record<string, number>;
  locations: Record<string, number[]>;
}

export interface BrowserDeviation {
  name: string;
  label: string;
  category: "structural" | "surface";
  unit: string;
  plainMeaning: string;
  direction: "too_high" | "too_low";
  draftValue: number;
  targetMean: number;
  contrastMean: number;
  cohensD: number;
  awayZ: number;
  awayMagnitude: number;
  sentences: number[];
}

export interface BrowserRefereeWarning {
  code: "variance_collapsed" | "over_corrected" | "surface_only" | "insufficient_change";
  message: string;
  evidence: string;
}

export interface BrowserScoreReport {
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
  sentences: string[];
  burrowsDelta: number;
  cosineDelta: number;
  axisPosition: number;
  structuralAlignmentZ: number;
  surfaceAlignmentZ: number;
  deviations: BrowserDeviation[];
  warnings: BrowserRefereeWarning[];
  values: Record<string, number>;
}

function splitParagraphs(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .trim()
    .split(/\n\s*\n+/)
    .map((block) => block.replace(/\s+/g, " ").trim())
    .filter((block) => block.length > 0);
}

function splitSentences(paragraph: string): string[] {
  const parts = paragraph.split(/(?<=[.!?])\s+(?=[A-Z`"'(])/);
  return parts.map((part) => part.trim()).filter((part) => part.length > 0);
}

function extractWords(sentence: string): string[] {
  const matches = sentence.match(/[A-Za-z0-9_'-]+/g);
  return (matches ?? []).filter((token) => /[A-Za-z0-9]/.test(token));
}

function populationStd(values: readonly number[]): number {
  if (values.length <= 1) {
    return 0;
  }

  const mean = values.reduce((acc, value) => acc + value, 0) / values.length;
  const variance = values.reduce((acc, value) => acc + (value - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function countNominalizationsInSentence(words: readonly string[]): number {
  let count = 0;

  for (const rawWord of words) {
    const clean = rawWord.toLowerCase().replace(/[^a-z]/g, "");
    if (clean.length < MIN_NOMINALIZATION_LENGTH) {
      continue;
    }
    if (CONCRETE_NOUN_EXCLUSIONS.has(clean)) {
      continue;
    }
    const stem = clean.endsWith("s") && clean.length > MIN_NOMINALIZATION_LENGTH ? clean.slice(0, -1) : clean;
    const isNominalization = NOMINALIZATION_SUFFIXES.some(
      (suffix) => clean.endsWith(suffix) || stem.endsWith(suffix),
    );
    if (isNominalization) {
      count += 1;
    }
  }

  return count;
}

function countConcreteAnchors(sentence: string): number {
  const codeSpans = sentence.match(INLINE_CODE_PATTERN)?.length ?? 0;
  const numbers = sentence.match(NUMBER_OR_UNIT_PATTERN)?.length ?? 0;
  const namedTools = sentence.match(PROPER_TOOL_PATTERN)?.length ?? 0;
  return codeSpans + numbers + namedTools;
}

/**
 * Extract all 11 deterministic structural and surface features directly in the browser.
 *
 * Example:
 *   const report = extractBrowserFeatures("The cache expired. Latency dropped.");
 *   report.sentenceCount // 2
 */
export function extractBrowserFeatures(text: string): BrowserFeatureReport {
  const paragraphs = splitParagraphs(text);
  const sentences: string[] = [];

  for (const paragraph of paragraphs) {
    sentences.push(...splitSentences(paragraph));
  }

  const wordCounts = sentences.map((sentence) => extractWords(sentence).length);
  const totalWords = wordCounts.reduce((acc, count) => acc + count, 0);

  if (sentences.length === 0 || totalWords === 0) {
    return {
      wordCount: 0,
      sentenceCount: 0,
      paragraphCount: 0,
      sentences: [],
      values: {
        sentence_length_mean: 0,
        sentence_length_std: 0,
        paragraph_length_mean: 0,
        logical_connective_rate: 0,
        nominalization_rate: 0,
        concrete_referent_rate: 0,
        em_dash_rate: 0,
        semicolon_rate: 0,
        colon_rate: 0,
        expletive_opener_rate: 0,
        trailing_which_rate: 0,
      },
      locations: {},
    };
  }

  const rateScale = RATE_PER_WORDS / totalWords;
  const locations: Record<string, number[]> = {
    logical_connective_rate: [],
    nominalization_rate: [],
    concrete_referent_rate: [],
    em_dash_rate: [],
    semicolon_rate: [],
    colon_rate: [],
    expletive_opener_rate: [],
    trailing_which_rate: [],
  };

  let connectiveTotal = 0;
  let nominalizationTotal = 0;
  let concreteTotal = 0;
  let emDashTotal = 0;
  let semicolonTotal = 0;
  let colonTotal = 0;

  for (let i = 0; i < sentences.length; i += 1) {
    const sentence = sentences[i]!;
    const sentenceNumber = i + 1;
    const words = extractWords(sentence);

    const connectives = words.filter((word) => LOGICAL_CONNECTIVES.has(word.toLowerCase())).length;
    if (connectives > 0) {
      connectiveTotal += connectives;
      locations.logical_connective_rate!.push(sentenceNumber);
    }

    const nominalizations = countNominalizationsInSentence(words);
    if (nominalizations > 0) {
      nominalizationTotal += nominalizations;
      locations.nominalization_rate!.push(sentenceNumber);
    }

    const concrete = countConcreteAnchors(sentence);
    if (concrete > 0) {
      concreteTotal += concrete;
      locations.concrete_referent_rate!.push(sentenceNumber);
    }

    const emDashes = sentence.match(EM_DASH_PATTERN)?.length ?? 0;
    if (emDashes > 0) {
      emDashTotal += emDashes;
      locations.em_dash_rate!.push(sentenceNumber);
    }

    const semicolons = (sentence.match(/;/g) ?? []).length;
    if (semicolons > 0) {
      semicolonTotal += semicolons;
      locations.semicolon_rate!.push(sentenceNumber);
    }

    const colons = (sentence.match(/:/g) ?? []).length;
    if (colons > 0) {
      colonTotal += colons;
      locations.colon_rate!.push(sentenceNumber);
    }

    if (EXPLETIVE_OPENER_PATTERN.test(sentence)) {
      locations.expletive_opener_rate!.push(sentenceNumber);
    }

    if (TRAILING_WHICH_PATTERN.test(sentence)) {
      locations.trailing_which_rate!.push(sentenceNumber);
    }
  }

  const allSentenceIndices = sentences.map((_, index) => index + 1);
  locations.sentence_length_mean = allSentenceIndices;
  locations.sentence_length_std = allSentenceIndices;
  locations.paragraph_length_mean = allSentenceIndices;

  const values: Record<string, number> = {
    sentence_length_mean: totalWords / sentences.length,
    sentence_length_std: populationStd(wordCounts),
    paragraph_length_mean: sentences.length / Math.max(1, paragraphs.length),
    logical_connective_rate: connectiveTotal * rateScale,
    nominalization_rate: nominalizationTotal * rateScale,
    concrete_referent_rate: concreteTotal * rateScale,
    em_dash_rate: emDashTotal * rateScale,
    semicolon_rate: semicolonTotal * rateScale,
    colon_rate: colonTotal * rateScale,
    expletive_opener_rate: locations.expletive_opener_rate!.length / sentences.length,
    trailing_which_rate: locations.trailing_which_rate!.length / sentences.length,
  };

  return {
    wordCount: totalWords,
    sentenceCount: sentences.length,
    paragraphCount: paragraphs.length,
    sentences,
    values,
    locations,
  };
}

function standardizeStatValue(value: number, stat: TagmemeFeatureStat): number {
  if (stat.pooledStd < ZERO_FLOOR) {
    return 0;
  }
  return (value - stat.pooledMean) / stat.pooledStd;
}

function dotProduct(left: readonly number[], right: readonly number[]): number {
  let total = 0;
  for (let i = 0; i < left.length; i += 1) {
    total += left[i]! * right[i]!;
  }
  return total;
}

function vectorNorm(values: readonly number[]): number {
  return Math.sqrt(dotProduct(values, values));
}

function computeAwayDeviations(
  report: BrowserFeatureReport,
  draftZ: readonly number[],
  targetZ: readonly number[],
  stats: readonly TagmemeFeatureStat[],
): BrowserDeviation[] {
  const deviations: BrowserDeviation[] = [];

  for (let i = 0; i < stats.length; i += 1) {
    const stat = stats[i]!;
    if (Math.abs(stat.cohensD) < EFFECT_THRESHOLD) {
      continue;
    }

    const deltaZ = draftZ[i]! - targetZ[i]!;
    const awayZ = stat.cohensD > 0 ? -deltaZ : deltaZ;
    const direction: "too_high" | "too_low" = stat.cohensD > 0 ? "too_low" : "too_high";
    if (awayZ < MIN_AWAY_Z) {
      continue;
    }

    deviations.push({
      name: stat.name,
      label: stat.label,
      category: stat.category,
      unit: stat.unit,
      plainMeaning: stat.plainMeaning,
      direction,
      draftValue: report.values[stat.name] ?? 0,
      targetMean: stat.targetMean,
      contrastMean: stat.contrastMean,
      cohensD: stat.cohensD,
      awayZ,
      awayMagnitude: awayZ * Math.abs(stat.cohensD),
      sentences: report.locations[stat.name] ?? [],
    });
  }

  deviations.sort((a, b) => b.awayMagnitude - a.awayMagnitude);
  return deviations;
}

function computeCategoryAlignmentZ(
  draftZ: readonly number[],
  stats: readonly TagmemeFeatureStat[],
  category: "structural" | "surface",
): number {
  const aligned: number[] = [];
  for (let i = 0; i < stats.length; i += 1) {
    const stat = stats[i]!;
    if (stat.category !== category || Math.abs(stat.cohensD) < EFFECT_THRESHOLD) {
      continue;
    }
    const sign = stat.cohensD > 0 ? 1 : -1;
    aligned.push(draftZ[i]! * sign);
  }
  if (aligned.length === 0) {
    return 0;
  }
  return aligned.reduce((acc, val) => acc + val, 0) / aligned.length;
}

function sumCategoryAway(deviations: readonly BrowserDeviation[], category: "structural" | "surface"): number {
  return deviations
    .filter((item) => item.category === category)
    .reduce((acc, item) => acc + item.awayMagnitude, 0);
}

/**
 * Score a draft against a validated tagmeme profile, optionally comparing against
 * an earlier revision to trigger surface-only or insufficient-change warnings.
 */
export function analyzeDraftAgainstProfile(
  text: string,
  profile: TagmemeShowcase = TAGMEME_DATA,
  priorText?: string,
): BrowserScoreReport {
  const report = extractBrowserFeatures(text);
  const stats = profile.featureStats;

  const draftZ = stats.map((stat) => standardizeStatValue(report.values[stat.name] ?? 0, stat));
  const targetZ = stats.map((stat) => standardizeStatValue(stat.targetMean, stat));
  const contrastZ = stats.map((stat) => standardizeStatValue(stat.contrastMean, stat));

  const rawAxis = targetZ.map((targetValue, index) => targetValue - contrastZ[index]!);
  const axisLength = vectorNorm(rawAxis);
  const unitAxis = axisLength < ZERO_FLOOR ? rawAxis.map(() => 0) : rawAxis.map((v) => v / axisLength);

  const burrowsDelta =
    draftZ.reduce((acc, value, index) => acc + Math.abs(value - targetZ[index]!), 0) / stats.length;

  const draftNorm = vectorNorm(draftZ);
  const targetNorm = vectorNorm(targetZ);
  let cosineDelta = 1;
  if (draftNorm >= ZERO_FLOOR && targetNorm >= ZERO_FLOOR) {
    const similarity = Math.max(-1, Math.min(1, dotProduct(draftZ, targetZ) / (draftNorm * targetNorm)));
    cosineDelta = 1 - similarity;
  }

  const draftProj = dotProduct(draftZ, unitAxis);
  const targetProj = dotProduct(targetZ, unitAxis);
  const contrastProj = dotProduct(contrastZ, unitAxis);
  const projSpan = targetProj - contrastProj;
  const axisPosition = Math.abs(projSpan) < ZERO_FLOOR ? 0.5 : (draftProj - contrastProj) / projSpan;

  const structuralAlignmentZ = computeCategoryAlignmentZ(draftZ, stats, "structural");
  const surfaceAlignmentZ = computeCategoryAlignmentZ(draftZ, stats, "surface");

  const deviations = computeAwayDeviations(report, draftZ, targetZ, stats);
  const warnings: BrowserRefereeWarning[] = [];

  const stdStat = stats.find((stat) => stat.name === "sentence_length_std");
  if (
    stdStat &&
    report.sentenceCount >= MIN_SENTENCES_FOR_VARIANCE &&
    stdStat.targetMean > ZERO_FLOOR
  ) {
    const draftStd = report.values.sentence_length_std ?? 0;
    if (draftStd / stdStat.targetMean < VARIANCE_COLLAPSE_RATIO) {
      warnings.push({
        code: "variance_collapsed",
        message: "Sentence lengths collapsed to uniform cadence, so the prose reads mechanically even.",
        evidence: `draft SD=${draftStd.toFixed(2)} vs target ${stdStat.targetMean.toFixed(2)}`,
      });
    }
  }

  if (axisPosition > OVER_CORRECTION_AXIS_LIMIT) {
    warnings.push({
      code: "over_corrected",
      message: "Draft overshoots past the target corpus along separating features.",
      evidence: `axis_position=${axisPosition.toFixed(2)} (target=1.00)`,
    });
  }

  if (priorText && priorText.trim().length > 0) {
    const priorReport = extractBrowserFeatures(priorText);
    const priorZ = stats.map((stat) => standardizeStatValue(priorReport.values[stat.name] ?? 0, stat));
    const priorDeviations = computeAwayDeviations(priorReport, priorZ, targetZ, stats);

    const deltaVec = draftZ.map((value, index) => value - priorZ[index]!);
    const movement = vectorNorm(deltaVec);
    if (deviations.length > 0 && movement < INSUFFICIENT_CHANGE_L2) {
      warnings.push({
        code: "insufficient_change",
        message: "Revision barely moved in feature space while deviations remain.",
        evidence: `L2 delta=${movement.toFixed(3)}`,
      });
    }

    const priorSurface = sumCategoryAway(priorDeviations, "surface");
    const currentSurface = sumCategoryAway(deviations, "surface");
    const priorStructural = sumCategoryAway(priorDeviations, "structural");
    const currentStructural = sumCategoryAway(deviations, "structural");

    const priorSurfaceCount = priorDeviations.filter((item) => item.category === "surface").length;
    const currentSurfaceCount = deviations.filter((item) => item.category === "surface").length;
    const priorStructuralCount = priorDeviations.filter((item) => item.category === "structural").length;
    const currentStructuralCount = deviations.filter((item) => item.category === "structural").length;

    const surfacePctChange =
      priorSurface > ZERO_FLOOR
        ? Math.round(((currentSurface - priorSurface) / priorSurface) * 100)
        : 0;
    const structuralPctChange =
      priorStructural > ZERO_FLOOR
        ? Math.round(((currentStructural - priorStructural) / priorStructural) * 100)
        : 0;

    const surfaceDrop = priorSurface - currentSurface;
    const structuralDrop = priorStructural - currentStructural;
    if (
      surfaceDrop >= SURFACE_IMPROVEMENT_MIN &&
      structuralDrop < STRUCTURAL_IMPROVEMENT_MIN &&
      currentStructural > 0
    ) {
      warnings.push({
        code: "surface_only",
        message: "Revision removed surface punctuation without fixing underlying nominalizations or cadence.",
        evidence: `surface drift ${surfacePctChange >= 0 ? "+" : ""}${surfacePctChange}% (${priorSurfaceCount}→${currentSurfaceCount} flags), structural drift ${structuralPctChange >= 0 ? "+" : ""}${structuralPctChange}% (${priorStructuralCount}→${currentStructuralCount} flags)`,
      });
    }
  }

  return {
    wordCount: report.wordCount,
    sentenceCount: report.sentenceCount,
    paragraphCount: report.paragraphCount,
    sentences: report.sentences,
    burrowsDelta,
    cosineDelta,
    axisPosition,
    structuralAlignmentZ,
    surfaceAlignmentZ,
    deviations,
    warnings,
    values: report.values,
  };
}
