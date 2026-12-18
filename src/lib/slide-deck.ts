import type { MatrixCell, ProjectCaseStudy } from "@/contracts/showcase";

/**
 * Pure presentation navigation, keyboard/swipe resolution, speaker-note builders, and URL query sync.
 *
 * Kept DOM-free so clicker shortcuts, modifier guards, button-focus safety,
 * and deep-linked slide state stay deterministic and unit-tested.
 */

export const SLIDE_BEATS = [
  { id: "problem", shortLabel: "01 Intuition", title: "Problem & Intuition" },
  { id: "evidence", shortLabel: "02 Evidence", title: "Visual Evidence" },
  { id: "architecture", shortLabel: "03 Mechanism", title: "System Architecture" },
  { id: "tradeoffs", shortLabel: "04 Trade-Offs", title: "Design Trade-Offs" },
  { id: "audit", shortLabel: "05 Audit", title: "Audit & Limits" },
  { id: "summary", shortLabel: "06 Takeaways", title: "Takeaways & Source" },
] as const;

export interface PresentationKeyInput {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  presenting: boolean;
  targetTagName: string | null;
  isContentEditable: boolean;
  slideCount: number;
  currentSlide: number;
}

export type PresentationKeyAction =
  | { type: "none" }
  | { type: "toggle"; preventDefault: boolean }
  | { type: "toggleNotes"; preventDefault: boolean }
  | { type: "close"; preventDefault: boolean }
  | { type: "goto"; slideIndex: number; preventDefault: boolean };

const TYPING_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);
const SPACE_ACTIVATED_TAGS = new Set(["BUTTON", "A", "INPUT", "TEXTAREA", "SELECT"]);

function clampSlide(index: number, slideCount: number): number {
  if (slideCount <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(slideCount - 1, index));
}

export function resolvePresentationKeyAction(
  input: PresentationKeyInput,
): PresentationKeyAction {
  // Never intercept browser shortcuts such as Cmd+P / Ctrl+P (print).
  if (input.metaKey || input.ctrlKey || input.altKey) {
    return { type: "none" };
  }

  if (input.presenting && input.key === "Escape") {
    return { type: "close", preventDefault: true };
  }

  const tag = (input.targetTagName ?? "").toUpperCase();
  if (input.isContentEditable || TYPING_TAGS.has(tag)) {
    return { type: "none" };
  }

  if (input.key === "p" || input.key === "P") {
    return { type: "toggle", preventDefault: true };
  }

  if (!input.presenting) {
    return { type: "none" };
  }

  if (input.key === "n" || input.key === "N") {
    return { type: "toggleNotes", preventDefault: true };
  }

  if (input.key === " ") {
    // Allow Space to activate a focused interactive control inside a slide.
    if (SPACE_ACTIVATED_TAGS.has(tag)) {
      return { type: "none" };
    }
    const delta = input.shiftKey ? -1 : 1;
    return {
      type: "goto",
      slideIndex: clampSlide(input.currentSlide + delta, input.slideCount),
      preventDefault: true,
    };
  }

  if (input.key === "ArrowRight" || input.key === "PageDown") {
    return {
      type: "goto",
      slideIndex: clampSlide(input.currentSlide + 1, input.slideCount),
      preventDefault: true,
    };
  }

  if (input.key === "ArrowLeft" || input.key === "PageUp" || input.key === "Backspace") {
    return {
      type: "goto",
      slideIndex: clampSlide(input.currentSlide - 1, input.slideCount),
      preventDefault: true,
    };
  }

  if (input.key === "Home") {
    return { type: "goto", slideIndex: 0, preventDefault: true };
  }

  if (input.key === "End") {
    return {
      type: "goto",
      slideIndex: clampSlide(input.slideCount - 1, input.slideCount),
      preventDefault: true,
    };
  }

  if (/^[1-9]$/.test(input.key)) {
    const parsed = Number.parseInt(input.key, 10) - 1;
    if (parsed >= 0 && parsed < input.slideCount) {
      return { type: "goto", slideIndex: parsed, preventDefault: true };
    }
  }

  return { type: "none" };
}

export function parsePresentationSearch(
  search: string,
  slideCount: number,
): { presenting: boolean; slideIndex: number } {
  const params = new URLSearchParams(search);
  const presenting = params.get("present") === "1";
  const rawSlide = params.get("slide");
  const parsed = rawSlide ? Number.parseInt(rawSlide, 10) : 1;
  const slideIndex = Number.isFinite(parsed)
    ? clampSlide(parsed - 1, slideCount)
    : 0;
  return { presenting, slideIndex };
}

export function buildPresentationSearch(
  currentSearch: string,
  presenting: boolean,
  slideIndex: number,
): string {
  const params = new URLSearchParams(currentSearch);
  if (presenting) {
    params.set("present", "1");
    params.set("slide", String(slideIndex + 1));
  } else {
    params.delete("present");
    params.delete("slide");
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}

/** Minimum horizontal drag distance required to advance or rewind a touch slide. */
const SWIPE_THRESHOLD_PX = 56;

/** Minimum horizontal-to-vertical ratio so vertical reading scrolls do not trigger slide swipes. */
const SWIPE_HORIZONTAL_RATIO = 1.5;

export function resolveSwipeSlideIndex(
  dx: number,
  dy: number,
  currentSlide: number,
  slideCount: number,
): number | null {
  if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy) * SWIPE_HORIZONTAL_RATIO) {
    return null;
  }
  if (dx < 0 && currentSlide < slideCount - 1) {
    return currentSlide + 1;
  }
  if (dx > 0 && currentSlide > 0) {
    return currentSlide - 1;
  }
  return null;
}

export function matrixCellBadge(verdict: MatrixCell["verdict"]): {
  glyph: string;
  color: string;
  bg: string;
} {
  if (verdict === "pass") {
    return { glyph: "✓", color: "var(--positive)", bg: "var(--positive-soft)" };
  }
  if (verdict === "fail") {
    return { glyph: "✕", color: "var(--danger)", bg: "var(--danger-soft)" };
  }
  return { glyph: "~", color: "var(--warning)", bg: "var(--warning-soft)" };
}

export function buildSpeakerNotesForSlide(
  project: ProjectCaseStudy,
  slideIndex: number,
): string[] {
  if (slideIndex === 0) {
    const notes = [
      project.whiteboard.situation,
      project.whiteboard.complication,
      project.whiteboard.coreQuestion,
    ];
    if (project.walkthrough) {
      notes.push(`${project.walkthrough.label} - ${project.walkthrough.result}`);
    }
    return notes;
  }
  if (slideIndex === 1) {
    return project.evidence.cards.map(
      (card) =>
        `${card.label} (${card.value}${card.baseline ? `, ${card.baseline}` : ""}) - ${card.meaning}`,
    );
  }
  if (slideIndex === 2) {
    return project.architecture.layers.map(
      (layer) => `${layer.stage} (${layer.title}, ${layer.metric}) - ${layer.constraint}`,
    );
  }
  if (slideIndex === 3) {
    return [
      ...project.tradeoffs.options.map(
        (opt) => `${opt.name} (${opt.status}) - ${opt.mechanism} ${opt.upside}`,
      ),
      project.tradeoffs.verdict,
    ];
  }
  if (slideIndex === 4) {
    const notes = [
      project.failureAudit.whatLookedGreen,
      project.failureAudit.whatTheAuditCaught,
      project.failureAudit.howItWasFixed,
    ];
    if (project.failureAudit.honestLimit) {
      notes.push(project.failureAudit.honestLimit);
    }
    return notes;
  }
  return project.takeHome.points.map((pt, i) => `0${i + 1} - ${pt}`);
}
