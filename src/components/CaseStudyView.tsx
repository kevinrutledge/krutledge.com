"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { ProjectCaseStudy } from "@/contracts/showcase";
import {
  SLIDE_BEATS,
  buildPresentationSearch,
  matrixCellBadge,
  parsePresentationSearch,
  resolvePresentationKeyAction,
} from "@/lib/slide-deck";
import { InteractiveWidget } from "./InteractiveWidget";
import { LayeredArchitecture } from "./LayeredArchitecture";
import { SlideDeckOverlay } from "./SlideDeckOverlay";

interface SlideDeckQuerySyncProps {
  onSync: (presenting: boolean, slideIndex: number) => void;
}

/**
 * Reactively synchronizes ?present=1&slide=N from client-side Link navigations and browser history.
 */
function SlideDeckQuerySync({ onSync }: SlideDeckQuerySyncProps) {
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();

  useEffect(() => {
    const parsed = parsePresentationSearch(searchKey ? `?${searchKey}` : "", SLIDE_BEATS.length);
    onSync(parsed.presenting, parsed.slideIndex);
  }, [onSync, searchKey]);

  return null;
}

interface RenderedKeyFormula {
  label: string;
  formulaHtml: string;
  attributionHtml: string;
  symbolsHtml?: readonly string[];
  derivation?: {
    summary: string;
    stepsHtml: readonly string[];
  };
}

interface CaseStudyViewProps {
  project: ProjectCaseStudy;
  renderedFormula?: RenderedKeyFormula;
  renderedDetailItems?: readonly string[];
}

/**
 * Dual-mode case study viewer:
 * - Deep-dive projects: Intuition & Worked Trace -> Visual Evidence -> Architecture
 *   -> Trade-Off Matrix -> Audit, Honest Limits & Expandable Technical Details.
 * - Compact projects (focused tools/apps): Interactive Explorer first -> Key Decisions & Bug Caught
 *   -> Expandable Deep Dive.
 * - Slide Deck (Open Slide Deck button, P key, or ?present=1&slide=N): 6-slide visual overlay.
 */
export function CaseStudyView({
  project,
  renderedFormula,
  renderedDetailItems,
}: CaseStudyViewProps) {
  const [presenting, setPresenting] = useState<boolean>(false);
  const [slideIndex, setSlideIndex] = useState<number>(0);
  const [showNotes, setShowNotes] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const syncUrl = useCallback((nextPresenting: boolean, nextSlide: number) => {
    const nextSearch = buildPresentationSearch(
      window.location.search,
      nextPresenting,
      nextSlide,
    );
    const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
    window.history.replaceState(null, "", nextUrl);
  }, []);

  const openPresentation = useCallback(
    (targetSlide = 0) => {
      if (document.activeElement instanceof HTMLElement) {
        previousFocusRef.current = document.activeElement;
      }
      setSlideIndex(targetSlide);
      setPresenting(true);
      syncUrl(true, targetSlide);
    },
    [syncUrl],
  );

  const closePresentation = useCallback(() => {
    setPresenting(false);
    setShowNotes(false);
    setSlideIndex(0);
    syncUrl(false, 0);
    const focusTarget = previousFocusRef.current;
    previousFocusRef.current = null;
    if (focusTarget && focusTarget.isConnected) {
      window.requestAnimationFrame(() => focusTarget.focus());
    }
  }, [syncUrl]);

  const selectSlide = useCallback(
    (nextSlide: number) => {
      setSlideIndex(nextSlide);
      syncUrl(true, nextSlide);
    },
    [syncUrl],
  );

  const handleQuerySync = useCallback((nextPresenting: boolean, nextSlide: number) => {
    setPresenting(nextPresenting);
    if (nextPresenting) {
      setSlideIndex(nextSlide);
    } else {
      setShowNotes(false);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!presenting) {
      document.documentElement.removeAttribute("data-presenting");
      return;
    }

    document.documentElement.setAttribute("data-presenting", "true");
    return () => {
      document.documentElement.removeAttribute("data-presenting");
    };
  }, [presenting]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      const target = event.target as HTMLElement | null;
      const action = resolvePresentationKeyAction({
        key: event.key,
        metaKey: event.metaKey,
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        presenting,
        targetTagName: target?.tagName ?? null,
        isContentEditable: Boolean(target?.isContentEditable),
        slideCount: SLIDE_BEATS.length,
        currentSlide: slideIndex,
      });

      if (action.type === "none") {
        return;
      }
      if (action.preventDefault) {
        event.preventDefault();
      }
      if (action.type === "toggle") {
        if (presenting) {
          closePresentation();
        } else {
          openPresentation(0);
        }
      } else if (action.type === "toggleNotes") {
        setShowNotes((prev) => !prev);
      } else if (action.type === "close") {
        closePresentation();
      } else if (action.type === "goto") {
        selectSlide(action.slideIndex);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closePresentation, openPresentation, presenting, selectSlide, slideIndex]);

  const wb = project.whiteboard;
  const tradeoffs = project.tradeoffs;
  const arch = project.architecture;
  const evidence = project.evidence;
  const audit = project.failureAudit;
  const vis = project.deckVisuals;
  const isCompact = project.depthTier === "compact";
  const auditLabels = audit.stepLabels ?? ["Initial Result", "What Broke", "Shipped Fix"];

  const beforeAfterStrip = (
    <div className="relative grid overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] md:grid-cols-2">
      {/* Before: Muted baseline */}
      <div className="flex flex-col justify-between bg-[var(--surface-subtle)] p-5 sm:p-6 md:border-r md:border-[var(--border)] md:pr-8">
        <div className="flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
          <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--border-strong)]" />
          <span>Before · {vis.beforeAfter.beforeLabel}</span>
        </div>
        <p className="mt-2 font-mono text-xl font-semibold tabular-nums tracking-tight text-[var(--ink-muted)]">
          {vis.beforeAfter.beforeValue}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
          {vis.beforeAfter.beforeNote}
        </p>
      </div>

      {/* Seam-anchored transition icon */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-10 -my-4 flex justify-center md:absolute md:left-1/2 md:top-1/2 md:my-0 md:-translate-x-1/2 md:-translate-y-1/2"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--positive)] shadow-sm">
          <svg
            className="h-4 w-4 md:hidden"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 3.5v9M4.5 9l3.5 3.5L11.5 9" />
          </svg>
          <svg
            className="hidden h-4 w-4 md:block"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
          </svg>
        </span>
      </div>

      {/* After: Highlighted outcome */}
      <div
        className="flex flex-col justify-between border-t border-[var(--border)] p-5 sm:p-6 md:border-t-0 md:pl-8"
        style={{ backgroundColor: "var(--positive-soft)" }}
      >
        <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--positive)]">
          <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--positive)]" />
          <span>After · {vis.beforeAfter.afterLabel}</span>
        </div>
        <p className="mt-2 font-mono text-xl font-bold tabular-nums tracking-tight text-[var(--ink)]">
          {vis.beforeAfter.afterValue}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
          {vis.beforeAfter.afterNote}
        </p>
      </div>
    </div>
  );

  const keyFormulaCallout = renderedFormula && (
    <figure className="rounded-xl border border-[var(--border)] border-l-2 border-l-[var(--accent)] bg-[var(--surface-subtle)] p-5 sm:p-6">
      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
        Finalized Formula · {renderedFormula.label}
      </p>
      <div
        className="mt-3 overflow-x-auto py-1 text-[var(--ink)]"
        dangerouslySetInnerHTML={{ __html: renderedFormula.formulaHtml }}
      />
      {renderedFormula.symbolsHtml && renderedFormula.symbolsHtml.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-[var(--border)] pt-3 text-xs leading-relaxed text-[var(--ink-muted)]">
          {renderedFormula.symbolsHtml.map((itemHtml, idx) => (
            <li key={idx} dangerouslySetInnerHTML={{ __html: itemHtml }} />
          ))}
        </ul>
      )}
      <figcaption
        className="mt-3 max-w-[65ch] border-t border-[var(--border)] pt-3 text-sm leading-relaxed text-[var(--ink-muted)]"
        dangerouslySetInnerHTML={{ __html: renderedFormula.attributionHtml }}
      />
      {renderedFormula.derivation && (
        <details className="mt-3 border-t border-[var(--border)] pt-3">
          <summary className="cursor-pointer font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
            {renderedFormula.derivation.summary}
          </summary>
          <ol className="mt-3 max-w-[65ch] list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[var(--ink-muted)]">
            {renderedFormula.derivation.stepsHtml.map((stepHtml, idx) => (
              <li key={idx} dangerouslySetInnerHTML={{ __html: stepHtml }} />
            ))}
          </ol>
        </details>
      )}
    </figure>
  );

  const technicalDetailsDrawer = project.technicalDetails && (
    <details className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <summary className="cursor-pointer font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
        {project.technicalDetails.summary}
      </summary>
      <ul className="mt-4 max-w-[65ch] list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-[var(--ink-muted)]">
        {renderedDetailItems
          ? renderedDetailItems.map((html, idx) => (
              <li key={project.technicalDetails!.items[idx]} dangerouslySetInnerHTML={{ __html: html }} />
            ))
          : project.technicalDetails.items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </details>
  );

  if (isCompact) {
    return (
      <div className="space-y-12">
        <Suspense fallback={null}>
          <SlideDeckQuerySync onSync={handleQuerySync} />
        </Suspense>
        {presenting && mounted && (
          <SlideDeckOverlay
            project={project}
            slideIndex={slideIndex}
            showNotes={showNotes}
            onToggleNotes={() => setShowNotes((prev) => !prev)}
            onSelectSlide={selectSlide}
            onClose={closePresentation}
          />
        )}

        {/* Compact Section 01: Interactive Tool First */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl space-y-1.5">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                01 · {evidence.eyebrow}
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
                {evidence.assertionTitle}
              </h2>
              {evidence.figureGuide && (
                <p className="max-w-[65ch] pt-1 text-[15px] leading-relaxed text-[var(--ink-muted)]">
                  {evidence.figureGuide}
                </p>
              )}
            </div>
            {project.externalLiveUrl && (
              <a
                href={project.externalLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-[var(--accent)] hover:underline"
              >
                Open live app ↗
              </a>
            )}
          </div>

          <InteractiveWidget widget={project.interactiveWidget} mode="deck" />

          <div className="grid gap-6 border-t border-[var(--border)] pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {evidence.cards.map((card) => (
              <div key={card.label} className="space-y-1">
                <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                  {card.label}
                </p>
                <p className="font-mono text-base font-semibold tabular-nums text-[var(--ink)]">
                  {card.value}
                </p>
                {card.baseline && (
                  <p className="font-mono text-xs text-[var(--ink-muted)]">{card.baseline}</p>
                )}
                <p className="text-sm leading-relaxed text-[var(--ink-muted)]">{card.meaning}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Compact Section 02: Key Engineering Decisions & Bug Caught */}
        <section className="space-y-8 border-t border-[var(--border)] pt-12">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-3xl space-y-1.5">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                02 · {audit.eyebrow ?? "Key Decisions & Bug Caught"}
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
                {audit.assertionTitle}
              </h2>
            </div>
            <span className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--danger)]">
              {audit.deltaBadge}
            </span>
          </div>

          {beforeAfterStrip}

          <div className="grid gap-8 lg:grid-cols-3">
            <div className="border-t-2 border-[var(--border)] pt-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                {auditLabels[0]}
              </p>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink)]">
                {audit.whatLookedGreen}
              </p>
            </div>
            <div className="border-t-2 border-[var(--danger)] pt-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--danger)]">
                {auditLabels[1]}
              </p>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink)]">
                {audit.whatTheAuditCaught}
              </p>
            </div>
            <div className="border-t-2 border-[var(--positive)] pt-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--positive)]">
                {auditLabels[2]}
              </p>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink)]">
                {audit.howItWasFixed}
              </p>
            </div>
          </div>

          <p className="max-w-[65ch] border-l-2 border-[var(--positive)] pl-4 text-[15px] leading-relaxed text-[var(--ink)]">
            <strong className="font-mono text-xs uppercase tracking-wider text-[var(--positive)]">
              Tradeoff:{" "}
            </strong>
            {tradeoffs.verdict}
          </p>

          {audit.honestLimit && (
            <p className="max-w-[65ch] border-l-2 border-[var(--border-strong)] pl-4 text-sm leading-relaxed text-[var(--ink-muted)]">
              <strong className="font-mono text-xs uppercase tracking-wider text-[var(--ink)]">
                Scope &amp; Limits:{" "}
              </strong>
              {audit.honestLimit}
            </p>
          )}

          {keyFormulaCallout}

          {technicalDetailsDrawer}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      <Suspense fallback={null}>
        <SlideDeckQuerySync onSync={handleQuerySync} />
      </Suspense>
      {presenting && mounted && (
        <SlideDeckOverlay
          project={project}
          slideIndex={slideIndex}
          showNotes={showNotes}
          onToggleNotes={() => setShowNotes((prev) => !prev)}
          onSelectSlide={selectSlide}
          onClose={closePresentation}
        />
      )}

      {/* Section 01: Intuition, Before -> After & Concrete Worked Trace */}
      <section className="space-y-8">
        <div className="max-w-3xl space-y-2">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
            01 · {wb.eyebrow ?? "Problem & Intuition"}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
            {wb.impactHeadline}
          </h2>
          <p className="font-mono text-xs font-medium text-[var(--ink-muted)]">
            {wb.scopeSummary}
          </p>
        </div>

        {beforeAfterStrip}

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="border-t-2 border-[var(--border)] pt-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Starting Point
            </p>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink)]">{wb.situation}</p>
          </div>
          <div className="border-t-2 border-[var(--danger)] pt-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--danger)]">
              Where Naive Baselines Break
            </p>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink)]">{wb.complication}</p>
          </div>
          <div className="border-t-2 border-[var(--accent)] pt-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Core Question
            </p>
            <p className="mt-2.5 text-[15px] font-medium leading-relaxed text-[var(--ink)]">
              {wb.coreQuestion}
            </p>
          </div>
        </div>

        {project.walkthrough && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Worked Example · {project.walkthrough.label}
              </p>
              <span className="font-mono text-xs text-[var(--ink-muted)]">{wb.scaleOrScope}</span>
            </div>
            <p className="mt-2.5 rounded-lg bg-[var(--surface-subtle)] px-3.5 py-2.5 font-mono text-xs leading-relaxed text-[var(--ink)]">
              {project.walkthrough.sample}
            </p>
            <ol className="mt-3 grid gap-3 sm:grid-cols-3">
              {project.walkthrough.steps.map((step, idx) => (
                <li
                  key={step}
                  className="border-t border-[var(--border)] pt-2.5 text-sm leading-relaxed text-[var(--ink-muted)]"
                >
                  <span className="mr-1.5 font-mono text-xs font-semibold text-[var(--ink)]">
                    0{idx + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <p className="mt-3 border-t border-[var(--border)] pt-2.5 text-sm font-medium text-[var(--ink)]">
              {project.walkthrough.result}
            </p>
          </div>
        )}

        <div className="max-w-[65ch] border-l-2 border-[var(--border-strong)] pl-4">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
            Operating Constraints ({wb.scaleOrScope})
          </p>
          <ul className="mt-2.5 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-[var(--ink)]">
            {wb.constraints.map((constraint) => (
              <li key={constraint}>{constraint}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Section 02: Visual Evidence Promoted Ahead of Trade-Offs */}
      <section className="space-y-8 border-t border-[var(--border)] pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl space-y-1.5">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              02 · {evidence.eyebrow}
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
              {evidence.assertionTitle}
            </h2>
            {evidence.figureGuide && (
              <p className="max-w-[65ch] pt-1 text-[15px] leading-relaxed text-[var(--ink-muted)]">
                {evidence.figureGuide}
              </p>
            )}
          </div>
          {project.liveAppPath && (
            <Link
              href={project.liveAppPath}
              className="text-sm font-semibold text-[var(--accent)] hover:underline"
            >
              Open full interactive app →
            </Link>
          )}
          {!project.liveAppPath && project.externalLiveUrl && (
            <a
              href={project.externalLiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-[var(--accent)] hover:underline"
            >
              Open live app ↗
            </a>
          )}
        </div>

        <InteractiveWidget widget={project.interactiveWidget} mode="deck" />

        <div className="grid gap-8 border-t border-[var(--border)] pt-6 sm:grid-cols-2">
          {evidence.cards.map((card) => (
            <div key={card.label} className="space-y-1.5">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                {card.label}
              </p>
              <p className="font-mono text-lg font-semibold tabular-nums text-[var(--ink)]">
                {card.value}
              </p>
              {card.baseline && (
                <p className="font-mono text-xs text-[var(--ink-muted)]">{card.baseline}</p>
              )}
              <p className="max-w-[55ch] text-sm leading-relaxed text-[var(--ink-muted)]">
                {card.meaning}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 03: System Architecture */}
      <section className="space-y-6 border-t border-[var(--border)] pt-12">
        <div className="max-w-3xl space-y-1.5">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
            03 · {arch.eyebrow ?? "System Architecture"}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
            {arch.assertionTitle}
          </h2>
        </div>
        <LayeredArchitecture layers={arch.layers} layout={arch.layout} />
      </section>

      {/* Section 04: Visual Decision Matrix + Design Trade-Offs */}
      <section className="space-y-8 border-t border-[var(--border)] pt-12">
        <div className="max-w-3xl space-y-1.5">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
            04 · {tradeoffs.eyebrow ?? "Design Trade-Offs"}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
            {tradeoffs.assertionTitle}
          </h2>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="px-4 py-3 font-semibold">Option</th>
                {vis.matrixColumns.map((col) => (
                  <th key={col} className="px-4 py-3 font-semibold">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {vis.matrixRows.map((row) => {
                const isChosen = row.status === "chosen";
                return (
                  <tr
                    key={row.option}
                    style={{ backgroundColor: isChosen ? "var(--accent-soft)" : "transparent" }}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="rounded px-1.5 py-0.5 font-mono text-xs font-semibold uppercase"
                          style={{
                            backgroundColor: isChosen
                              ? "var(--accent)"
                              : row.status === "rejected"
                                ? "var(--danger-soft)"
                                : "var(--surface-subtle)",
                            color: isChosen
                              ? "var(--solid-ink)"
                              : row.status === "rejected"
                                ? "var(--danger)"
                                : "var(--ink-muted)",
                          }}
                        >
                          {row.status}
                        </span>
                        <span className="text-sm font-semibold text-[var(--ink)]">{row.option}</span>
                      </div>
                    </td>
                    {row.cells.map((cell, cellIdx) => {
                      const badge = matrixCellBadge(cell.verdict);
                      return (
                        <td key={`${row.option}-${cellIdx}`} className="px-4 py-3">
                          <span className="inline-flex items-center gap-2 text-sm text-[var(--ink)]">
                            <span
                              aria-hidden="true"
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold"
                              style={{ backgroundColor: badge.bg, color: badge.color }}
                            >
                              {badge.glyph}
                            </span>
                            <span>{cell.label}</span>
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div
          className={`grid gap-6 ${
            tradeoffs.options.length === 4 ? "md:grid-cols-2" : "lg:grid-cols-3"
          }`}
        >
          {tradeoffs.options.map((opt) => (
            <div
              key={opt.name}
              className={`border-t-2 p-4 ${
                opt.status === "chosen" ? "rounded-b-lg bg-[var(--surface-subtle)]" : ""
              }`}
              style={{
                borderTopColor: opt.status === "chosen" ? "var(--accent)" : "var(--border)",
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-semibold text-[var(--ink)]">{opt.name}</h3>
                <span
                  className="shrink-0 font-mono text-xs font-semibold uppercase"
                  style={{
                    color:
                      opt.status === "chosen"
                        ? "var(--accent)"
                        : opt.status === "rejected"
                          ? "var(--danger)"
                          : "var(--ink-muted)",
                  }}
                >
                  {opt.status}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">{opt.mechanism}</p>
              <div className="mt-3 space-y-1.5 border-t border-[var(--border)] pt-2.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                <p>
                  <strong className="text-[var(--positive)]">Upside:</strong> {opt.upside}
                </p>
                <p>
                  <strong className="text-[var(--danger)]">Cost / Risk:</strong> {opt.costOrRisk}
                </p>
              </div>
            </div>
          ))}
        </div>

        <p className="max-w-[65ch] border-l-2 border-[var(--positive)] pl-4 text-[15px] leading-relaxed text-[var(--ink)]">
          <strong className="font-mono text-xs uppercase tracking-wider text-[var(--positive)]">
            Decision:{" "}
          </strong>
          {tradeoffs.verdict}
        </p>
      </section>

      {/* Section 05: Failure Mode Audit & Honest Scope Limits */}
      <section className="space-y-8 border-t border-[var(--border)] pt-12">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-3xl space-y-1.5">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--danger)]">
              05 · {audit.eyebrow ?? "What the Audit Caught"}
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
              {audit.assertionTitle}
            </h2>
          </div>
          <span className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--danger)]">
            {audit.deltaBadge}
          </span>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="border-t-2 border-[var(--border)] pt-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {auditLabels[0]}
            </p>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink)]">
              {audit.whatLookedGreen}
            </p>
          </div>
          <div className="border-t-2 border-[var(--danger)] pt-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--danger)]">
              {auditLabels[1]}
            </p>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink)]">
              {audit.whatTheAuditCaught}
            </p>
          </div>
          <div className="border-t-2 border-[var(--positive)] pt-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--positive)]">
              {auditLabels[2]}
            </p>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink)]">
              {audit.howItWasFixed}
            </p>
          </div>
        </div>

        {audit.honestLimit && (
          <p className="max-w-[65ch] border-l-2 border-[var(--border-strong)] pl-4 text-sm leading-relaxed text-[var(--ink-muted)]">
            <strong className="font-mono text-xs uppercase tracking-wider text-[var(--ink)]">
              Scope &amp; Limits:{" "}
            </strong>
            {audit.honestLimit}
          </p>
        )}

        {keyFormulaCallout}

        {technicalDetailsDrawer}
      </section>
    </div>
  );
}
