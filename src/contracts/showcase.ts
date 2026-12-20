/**
 * Strict Zod data contracts shared between exported ML/systems artifacts,
 * Markdown content, and browser-native interactive frontends.
 */

import { z } from "zod";

/** Current schema version enforced across all static showcase artifacts. */
export const SHOWCASE_SCHEMA_VERSION = 1;

export const ProjectPillarSchema = z.enum([
  "ML Systems",
  "Distributed Systems",
  "Data Science",
  "AI & MCP",
  "Full-Stack",
]);

export type ProjectPillar = z.infer<typeof ProjectPillarSchema>;

export const ProjectItemSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  pillar: ProjectPillarSchema,
  oneLineSummary: z.string().min(1),
  headlineMetric: z.string().min(1),
  metricMeaning: z.string().min(1),
  stack: z.array(z.string().min(1)).min(1),
  githubUrl: z.url(),
  keySourcePath: z.string().min(1),
  liveAppPath: z.string().min(1).optional(),
  externalLiveUrl: z.url().optional(),
  cliCommand: z.string().min(1),
  featured: z.boolean(),
});

export type ProjectItem = z.infer<typeof ProjectItemSchema>;

export const InteractiveWidgetKindSchema = z.enum([
  "fleet",
  "classifier",
  "tagmeme",
  "patch-eval",
  "apothecary",
  "chocobo",
  "prfc",
  "systems-scaling",
]);

export type InteractiveWidgetKind = z.infer<typeof InteractiveWidgetKindSchema>;

export const ArticleDiagramIdSchema = z.enum([
  "classifier-3way-cascade",
  "tagmeme-dual-bank",
  "mpi-barrier-skew",
  "k8s-prestop-drain",
]);

export type ArticleDiagramId = z.infer<typeof ArticleDiagramIdSchema>;

export const ProjectDepthTierSchema = z.enum(["deep-dive", "compact"]);
export type ProjectDepthTier = z.infer<typeof ProjectDepthTierSchema>;

export const ProjectWalkthroughSchema = z.object({
  label: z.string().min(1),
  sample: z.string().min(1),
  steps: z.array(z.string().min(1)).min(2),
  result: z.string().min(1),
});

export type ProjectWalkthrough = z.infer<typeof ProjectWalkthroughSchema>;

export const TechnicalDetailsSchema = z.object({
  summary: z.string().min(1),
  items: z.array(z.string().min(1)).min(1),
});

export type TechnicalDetails = z.infer<typeof TechnicalDetailsSchema>;

export const KeyFormulaDerivationSchema = z.object({
  summary: z.string().min(1),
  steps: z.array(z.string().min(1)).min(1),
});

export const KeyFormulaSchema = z.object({
  label: z.string().min(1),
  latex: z.string().min(1),
  attribution: z.string().min(1),
  symbols: z.array(z.string().min(1)).min(1).optional(),
  derivation: KeyFormulaDerivationSchema.optional(),
});

export type KeyFormula = z.infer<typeof KeyFormulaSchema>;

export const WhiteboardFrameSchema = z.object({
  eyebrow: z.string().min(1).optional(),
  impactHeadline: z.string().min(1),
  scopeSummary: z.string().min(1),
  situation: z.string().min(1),
  complication: z.string().min(1),
  coreQuestion: z.string().min(1),
  scaleOrScope: z.string().min(1),
  constraints: z.array(z.string().min(1)).min(1).max(6),
});

export type WhiteboardFrame = z.infer<typeof WhiteboardFrameSchema>;

export const TradeoffOptionSchema = z.object({
  name: z.string().min(1),
  status: z.enum(["baseline", "rejected", "chosen"]),
  mechanism: z.string().min(1),
  upside: z.string().min(1),
  costOrRisk: z.string().min(1),
});

export type TradeoffOption = z.infer<typeof TradeoffOptionSchema>;

export const TradeoffMatrixSchema = z.object({
  eyebrow: z.string().min(1).optional(),
  assertionTitle: z.string().min(1),
  options: z.array(TradeoffOptionSchema).min(2).max(6),
  verdict: z.string().min(1),
});

export type TradeoffMatrix = z.infer<typeof TradeoffMatrixSchema>;

export const ArchitectureLayerSchema = z.object({
  id: z.string().min(1),
  stage: z.string().min(1),
  title: z.string().min(1),
  metric: z.string().min(1),
  ioBoundary: z.string().min(1).optional(),
  constraint: z.string().min(1),
  sourceHint: z.string().min(1),
  sourceUrl: z.url().optional(),
});

export type ArchitectureLayer = z.infer<typeof ArchitectureLayerSchema>;

export const ArchitectureSpecSchema = z.object({
  eyebrow: z.string().min(1).optional(),
  assertionTitle: z.string().min(1),
  layout: z.enum(["pipeline", "portfolio"]),
  layers: z.array(ArchitectureLayerSchema).min(3).max(6),
});

export type ArchitectureSpec = z.infer<typeof ArchitectureSpecSchema>;

export const EvidenceCardSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
  baseline: z.string().optional(),
  meaning: z.string().min(1),
});

export type EvidenceCard = z.infer<typeof EvidenceCardSchema>;

export const EvidenceSpecSchema = z.object({
  eyebrow: z.string().min(1),
  assertionTitle: z.string().min(1),
  figureGuide: z.string().min(1).optional(),
  cards: z.array(EvidenceCardSchema).min(2).max(6),
});

export type EvidenceSpec = z.infer<typeof EvidenceSpecSchema>;

export const FailureAuditBeatSchema = z.object({
  eyebrow: z.string().min(1).optional(),
  assertionTitle: z.string().min(1),
  deltaBadge: z.string().min(1),
  stepLabels: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]).optional(),
  whatLookedGreen: z.string().min(1),
  whatTheAuditCaught: z.string().min(1),
  howItWasFixed: z.string().min(1),
  honestLimit: z.string().min(1).optional(),
});

export type FailureAuditBeat = z.infer<typeof FailureAuditBeatSchema>;

export const TakeHomeSpecSchema = z.object({
  assertionTitle: z.string().min(1),
  points: z.array(z.string().min(1)).min(2).max(5),
  repoAccess: z.enum(["public", "private-coursework"]),
  privateNotePath: z.string().min(1).optional(),
  privateAccessNote: z.string().min(1).optional(),
});

export type TakeHomeSpec = z.infer<typeof TakeHomeSpecSchema>;

export const MatrixCellSchema = z.object({
  verdict: z.enum(["pass", "warn", "fail"]),
  label: z.string().min(1),
});

export type MatrixCell = z.infer<typeof MatrixCellSchema>;

export const MatrixRowSchema = z.object({
  option: z.string().min(1),
  status: z.enum(["baseline", "rejected", "chosen"]),
  cells: z.tuple([MatrixCellSchema, MatrixCellSchema, MatrixCellSchema]),
});

export type MatrixRow = z.infer<typeof MatrixRowSchema>;

export const DeckVisualsSchema = z.object({
  beforeAfter: z.object({
    beforeLabel: z.string().min(1),
    beforeValue: z.string().min(1),
    beforeNote: z.string().min(1),
    afterLabel: z.string().min(1),
    afterValue: z.string().min(1),
    afterNote: z.string().min(1),
  }),
  whiteboardNodes: z
    .array(
      z.object({
        step: z.string().min(1),
        title: z.string().min(1),
        anchor: z.string().min(1),
      }),
    )
    .min(3)
    .max(5),
  matrixColumns: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]),
  matrixRows: z.array(MatrixRowSchema).min(2).max(6),
  auditSteps: z.tuple([
    z.object({ label: z.string().min(1), stat: z.string().min(1), summary: z.string().min(1) }),
    z.object({ label: z.string().min(1), stat: z.string().min(1), summary: z.string().min(1) }),
    z.object({ label: z.string().min(1), stat: z.string().min(1), summary: z.string().min(1) }),
  ]),
  takeawayTiles: z.tuple([
    z.object({ stat: z.string().min(1), label: z.string().min(1), caption: z.string().min(1) }),
    z.object({ stat: z.string().min(1), label: z.string().min(1), caption: z.string().min(1) }),
    z.object({ stat: z.string().min(1), label: z.string().min(1), caption: z.string().min(1) }),
  ]),
});

export type DeckVisuals = z.infer<typeof DeckVisualsSchema>;

export const ProjectCaseStudySchema = ProjectItemSchema.extend({
  takeaway: z.string().min(1),
  depthTier: ProjectDepthTierSchema.optional(),
  walkthrough: ProjectWalkthroughSchema.optional(),
  keyFormula: KeyFormulaSchema.optional(),
  technicalDetails: TechnicalDetailsSchema.optional(),
  whiteboard: WhiteboardFrameSchema,
  tradeoffs: TradeoffMatrixSchema,
  architecture: ArchitectureSpecSchema,
  evidence: EvidenceSpecSchema,
  failureAudit: FailureAuditBeatSchema,
  takeHome: TakeHomeSpecSchema,
  deckVisuals: DeckVisualsSchema,
  interactiveWidget: InteractiveWidgetKindSchema,
});

export type ProjectCaseStudy = z.infer<typeof ProjectCaseStudySchema>;

export const ModelSplitResultSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shortMeaning: z.string().min(1),
  testF1: z.number().min(0).max(1),
  testCiLow: z.number().min(0).max(1).nullable(),
  testCiHigh: z.number().min(0).max(1).nullable(),
  temporalF1: z.number().min(0).max(1),
  temporalCiLow: z.number().min(0).max(1).nullable(),
  temporalCiHigh: z.number().min(0).max(1).nullable(),
});

export type ModelSplitResult = z.infer<typeof ModelSplitResultSchema>;

export const YearsCurvePointSchema = z.object({
  years: z.number().int().min(0).max(15),
  logOdds: z.number(),
  annotation: z.string().optional(),
});

export type YearsCurvePoint = z.infer<typeof YearsCurvePointSchema>;

export const CalibrationBinSchema = z.object({
  binLabel: z.string().min(1),
  meanPredicted: z.number().min(0).max(1),
  observedRate: z.number().min(0).max(1),
  count: z.number().int().positive(),
});

export type CalibrationBin = z.infer<typeof CalibrationBinSchema>;

export const CalibrationSummarySchema = z.object({
  splitLabel: z.string().min(1),
  rowCount: z.number().int().positive(),
  positiveCount: z.number().int().positive(),
  threshold: z.number().min(0).max(1),
  brierScore: z.number().min(0).max(1),
  ece: z.number().min(0).max(1),
  prAuc: z.number().min(0).max(1),
  bins: z.array(CalibrationBinSchema).min(5),
});

export type CalibrationSummary = z.infer<typeof CalibrationSummarySchema>;

export const ClassifierShowcaseSchema = z.object({
  schemaVersion: z.literal(SHOWCASE_SCHEMA_VERSION),
  sourceRepo: z.url(),
  sourceDoc: z.string().min(1),
  testHardRowCount: z.number().int().positive(),
  temporalHardRowCount: z.number().int().positive(),
  mcnemarPValueLabel: z.string().min(1),
  rollbackSeconds: z.number().positive(),
  models: z.array(ModelSplitResultSchema).min(2),
  yearsCurve: z.array(YearsCurvePointSchema).min(4),
  calibration: CalibrationSummarySchema,
});

export type ClassifierShowcase = z.infer<typeof ClassifierShowcaseSchema>;

export const TagmemeFeatureStatSchema = z.object({
  name: z.string().min(1),
  label: z.string().min(1),
  category: z.enum(["structural", "surface"]),
  unit: z.string().min(1),
  plainMeaning: z.string().min(1),
  pooledMean: z.number(),
  pooledStd: z.number().nonnegative(),
  targetMean: z.number(),
  contrastMean: z.number(),
  cohensD: z.number(),
});

export type TagmemeFeatureStat = z.infer<typeof TagmemeFeatureStatSchema>;

export const TagmemePresetSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  summary: z.string().min(1),
  text: z.string().min(1),
  priorId: z.string().min(1).optional(),
});

export type TagmemePreset = z.infer<typeof TagmemePresetSchema>;

export const TagmemeCorpusPointSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  group: z.enum(["target", "contrast"]),
  structuralZ: z.number(),
  surfaceZ: z.number(),
});

export type TagmemeCorpusPoint = z.infer<typeof TagmemeCorpusPointSchema>;

export const TagmemeShowcaseSchema = z.object({
  schemaVersion: z.literal(SHOWCASE_SCHEMA_VERSION),
  sourceRepo: z.url(),
  profileName: z.string().min(1),
  warmLatencyMs: z.number().positive(),
  silhouetteScore2D: z.number().min(-1).max(1),
  featureStats: z.array(TagmemeFeatureStatSchema).min(5),
  corpusPoints: z.array(TagmemeCorpusPointSchema).min(6),
  presets: z.array(TagmemePresetSchema).min(2),
});

export type TagmemeShowcase = z.infer<typeof TagmemeShowcaseSchema>;

export const FleetBudgetPointSchema = z.object({
  budgetPercent: z.number().positive(),
  label: z.string().min(1),
  checkpointsInspected: z.number().int().positive(),
  ecodRecall: z.number().min(0).max(1),
  ecodCiLow: z.number().min(0).max(1),
  ecodCiHigh: z.number().min(0).max(1),
  sumRecall: z.number().min(0).max(1),
  sumCiLow: z.number().min(0).max(1),
  sumCiHigh: z.number().min(0).max(1),
});

export type FleetBudgetPoint = z.infer<typeof FleetBudgetPointSchema>;

export const FleetModelResultSchema = z.object({
  model: z.string().min(1),
  rows: z.number().int().positive(),
  failures: z.number().int().nonnegative(),
  ecodAp: z.number().min(0).max(1),
  sumAp: z.number().min(0).max(1),
  ecodCaughtAt: z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative(), z.number().int().nonnegative()]),
  sumCaughtAt: z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative(), z.number().int().nonnegative()]),
});

export type FleetModelResult = z.infer<typeof FleetModelResultSchema>;

export const FleetRetirementAgePointSchema = z.object({
  ageBucket: z.string().min(1),
  healthyExitSharePct: z.number().min(0).max(100),
  note: z.string().optional(),
});

export type FleetRetirementAgePoint = z.infer<typeof FleetRetirementAgePointSchema>;

export const FleetShowcaseSchema = z.object({
  schemaVersion: z.literal(SHOWCASE_SCHEMA_VERSION),
  sourceRepo: z.url(),
  sourceDocs: z.array(z.string().min(1)).min(1),
  heldOutWindow: z.string().min(1),
  modelsEvaluated: z.number().int().positive(),
  failuresWithin30Days: z.number().int().positive(),
  baseRatePercent: z.number().positive(),
  ecodMap: z.number().min(0).max(1),
  sumMap: z.number().min(0).max(1),
  smartCounters: z.array(z.string().min(1)).min(5),
  hazardComparison: z.object({
    modelsEvaluated: z.number().int().positive(),
    observedFailures: z.number().int().positive(),
    constantAfrExpected: z.number().positive(),
    constantAfrDeviance: z.number().positive(),
    weibullExpected: z.number().positive(),
    weibullDeviance: z.number().positive(),
    smart9WrapThresholdHours: z.number().int().positive(),
    droppedBeforeUnwrap: z.number().int().positive(),
    droppedAfterUnwrap: z.number().int().nonnegative(),
  }),
  budgets: z.array(FleetBudgetPointSchema).min(3),
  byModel: z.array(FleetModelResultSchema).min(10),
  retirementByAge: z.array(FleetRetirementAgePointSchema).min(5),
});

export type FleetShowcase = z.infer<typeof FleetShowcaseSchema>;

export const PatchSplitKeySchema = z.enum(["grouped", "repo", "agent", "check68"]);
export type PatchSplitKey = z.infer<typeof PatchSplitKeySchema>;

export const PatchSplitEntrySchema = z.object({
  ap: z.number().min(0).max(1),
  apLow: z.number().min(0).max(1),
  apHigh: z.number().min(0).max(1),
  diffVsChurn: z.number().nullable(),
  diffLow: z.number().nullable(),
  diffHigh: z.number().nullable(),
});

export type PatchSplitEntry = z.infer<typeof PatchSplitEntrySchema>;

export const PatchModelResultSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  featureCount: z.number().int().positive(),
  shortMeaning: z.string().min(1),
  splits: z.record(PatchSplitKeySchema, PatchSplitEntrySchema),
});

export type PatchModelResult = z.infer<typeof PatchModelResultSchema>;

export const PatchEvalShowcaseSchema = z.object({
  schemaVersion: z.literal(SHOWCASE_SCHEMA_VERSION),
  sourceRepo: z.url(),
  sourceDoc: z.string().min(1),
  totalPatches: z.number().int().positive(),
  cleanPatches: z.number().int().positive(),
  wrongCleanPatches: z.number().int().positive(),
  baseRate: z.number().positive(),
  bootstrapDraws: z.number().int().positive(),
  models: z.array(PatchModelResultSchema).min(4),
});

export type PatchEvalShowcase = z.infer<typeof PatchEvalShowcaseSchema>;

export const ApothecaryPolicyCategorySchema = z.enum([
  "bound",
  "baseline",
  "classical",
  "neural",
]);

export const ApothecaryPolicyResultSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: ApothecaryPolicyCategorySchema,
  shortMeaning: z.string().min(1),
  endingGold: z.number().nonnegative(),
  endingGoldCiLow: z.number().nonnegative(),
  endingGoldCiHigh: z.number().nonnegative(),
  meanL1: z.number().nonnegative(),
  s2S4L1: z.number().nonnegative(),
  puristL1: z.number().nonnegative(),
  flexL1: z.number().nonnegative(),
  discoveryPct: z.number().min(0).max(100),
  ttdTicks: z.number().nonnegative(),
  gmroi: z.number().nonnegative(),
  brier: z.number().min(0).max(1),
  ece: z.number().min(0).max(1),
  invariantsPct: z.number().min(0).max(100),
  weeklyL1: z.array(z.number().nonnegative()).length(16),
});

export type ApothecaryPolicyResult = z.infer<typeof ApothecaryPolicyResultSchema>;

export const ApothecaryWalScenarioSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  workers: z.number().int().positive(),
  summary: z.string().min(1),
  keyMetric: z.string().min(1),
  sqliteBusyErrors: z.number().int().nonnegative(),
  p95Ms: z.number().nonnegative(),
  invariantsOk: z.boolean(),
});

export type ApothecaryWalScenario = z.infer<typeof ApothecaryWalScenarioSchema>;

export const ApothecaryShowcaseSchema = z.object({
  schemaVersion: z.literal(SHOWCASE_SCHEMA_VERSION),
  sourceRepo: z.url(),
  sourceDoc: z.string().min(1),
  seeds: z.number().int().positive(),
  seasons: z.number().int().positive(),
  totalTicks: z.number().int().positive(),
  startingGold: z.number().int().positive(),
  maxActiveSkus: z.number().int().positive(),
  policies: z.array(ApothecaryPolicyResultSchema).min(5),
  plasticityAblation: z.object({
    neuralNaiveS2S4L1: z.number().positive(),
    neuralPlasticS2S4L1: z.number().positive(),
    l1ImprovementMl: z.number().positive(),
    goldGain: z.number().positive(),
    discoveryGainPct: z.number().positive(),
  }),
  walStressScenarios: z.array(ApothecaryWalScenarioSchema).length(5),
  syncComparison: z.object({
    fullWritesPerSec: z.number().positive(),
    normalWritesPerSec: z.number().positive(),
    walFramesCheckpointed: z.number().int().positive(),
  }),
});

export type ApothecaryShowcase = z.infer<typeof ApothecaryShowcaseSchema>;

export const WritingFrontmatterSchema = z.object({
  title: z.string().min(1),
  takeaway: z.string().min(1),
  kind: z.enum(["writing", "notes"]),
  category: z.string().min(1),
  publishedAt: z.iso.date(),
  readingMinutes: z.number().int().positive(),
  repoUrl: z.url().optional(),
});

export type WritingFrontmatter = z.infer<typeof WritingFrontmatterSchema>;

export interface WritingEntry extends WritingFrontmatter {
  slug: string;
  markdownBody: string;
  htmlBody: string;
}
