"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { ProjectCaseStudy } from "@/contracts/showcase";
import {
  SLIDE_BEATS,
  buildSpeakerNotesForSlide,
  matrixCellBadge,
  resolveSwipeSlideIndex,
} from "@/lib/slide-deck";
import { CopyCommand } from "./CopyCommand";
import { InteractiveWidget } from "./InteractiveWidget";
import { LayeredArchitecture } from "./LayeredArchitecture";
import { ThemeToggle } from "./ThemeToggle";

interface SlideDeckOverlayProps {
  project: ProjectCaseStudy;
  slideIndex: number;
  showNotes: boolean;
  onToggleNotes: () => void;
  onSelectSlide: (index: number) => void;
  onClose: () => void;
}

/**
 * Visual-first 6-beat Assertion-Evidence keynote overlay rendered into
 * document.body via portal. Keeps slides glanceable (rounded anchor figures,
 * spatial diagrams, color-coded decision matrix, visual audit flow, stat tiles)
 * while full case study talking points live inside the optional N-key Speaker Notes drawer.
 */
export function SlideDeckOverlay({
  project,
  slideIndex,
  showNotes,
  onToggleNotes,
  onSelectSlide,
  onClose,
}: SlideDeckOverlayProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const notesBodyRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>): void {
    const touch = event.touches[0];
    if (!touch) {
      return;
    }
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>): void {
    const start = touchStartRef.current;
    const touch = event.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) {
      return;
    }
    const nextSlide = resolveSwipeSlideIndex(
      touch.clientX - start.x,
      touch.clientY - start.y,
      slideIndex,
      SLIDE_BEATS.length,
    );
    if (nextSlide !== null) {
      onSelectSlide(nextSlide);
    }
  }

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (stageRef.current) {
      stageRef.current.scrollTop = 0;
    }
    if (notesBodyRef.current) {
      notesBodyRef.current.scrollTop = 0;
    }
  }, [slideIndex]);

  const beat = SLIDE_BEATS[slideIndex] ?? SLIDE_BEATS[0];
  const wb = project.whiteboard;
  const tradeoffs = project.tradeoffs;
  const arch = project.architecture;
  const evidence = project.evidence;
  const audit = project.failureAudit;
  const takeHome = project.takeHome;
  const vis = project.deckVisuals;
  const speakerNotes = buildSpeakerNotesForSlide(project, slideIndex);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} slide deck`}
      className="fixed inset-0 z-50 flex h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]"
    >
      {/* Top Slide Deck Chrome (stationary full-width so Notes toggle never shifts on click) */}
      <header className="shrink-0 border-b border-[var(--border)] px-4 py-2.5 sm:px-6 sm:py-3 lg:px-8 [@media(max-height:780px)]:py-2">
        <div className="flex w-full items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <span className="hidden shrink-0 rounded bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--ink)] sm:inline-flex">
              SLIDE DECK
            </span>
            <span className="truncate text-sm font-semibold text-[var(--ink)]">
              {project.title}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <span className="hidden font-mono text-xs text-[var(--ink-muted)] lg:inline">
              0{slideIndex + 1} / 0{SLIDE_BEATS.length} · {beat.title}
            </span>
            <button
              type="button"
              onClick={onToggleNotes}
              aria-expanded={showNotes}
              aria-controls="slide-speaker-notes"
              className="rounded-md border px-2 py-1 font-mono text-xs font-medium transition-colors sm:px-2.5"
              style={{
                borderColor: showNotes ? "var(--accent)" : "var(--border)",
                backgroundColor: showNotes ? "var(--accent-soft)" : "var(--surface)",
                color: showNotes ? "var(--accent)" : "var(--ink-muted)",
              }}
            >
              <span className="sm:hidden">Notes</span>
              <span className="hidden sm:inline">Notes (N)</span>
            </button>
            {project.liveAppPath && (
              <Link
                href={project.liveAppPath}
                className="hidden rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] sm:inline-flex"
              >
                Interactive App →
              </Link>
            )}
            {!project.liveAppPath && project.externalLiveUrl && (
              <a
                href={project.externalLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] sm:inline-flex"
              >
                Live App ↗
              </a>
            )}
            <ThemeToggle />
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] sm:px-3"
            >
              <span className="sm:hidden">Exit</span>
              <span className="hidden sm:inline">Exit (Esc)</span>
            </button>
          </div>
        </div>
      </header>

      {/* Responsive Split-Pane Workspace: Stage & Footer always share Col 1 for exact centering */}
      <div
        className={
          showNotes
            ? "grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_auto_auto] xl:grid-cols-[minmax(0,1fr)_20rem] xl:grid-rows-[minmax(0,1fr)_auto] 2xl:grid-cols-[minmax(0,1fr)_24rem]"
            : "grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_auto]"
        }
      >
        {/* Area A: Overflow-Safe, Optically Centered Slide Stage */}
        <div
          ref={stageRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="col-start-1 row-start-1 flex min-h-0 min-w-0 flex-col overflow-y-auto px-4 sm:px-6 lg:px-8 [scrollbar-gutter:stable_both-edges]"
        >
          <div className="mx-auto my-auto w-full max-w-6xl pt-5 pb-7 sm:pt-6 sm:pb-9 [@media(max-height:780px)]:py-3">
          {/* BEAT 01: Visual Tension (Before -> After) + Worked Trace or Whiteboard Decomposition */}
          {slideIndex === 0 && (
            <div className="space-y-6 [@media(max-height:780px)]:space-y-3.5">
              <div>
                <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
                  01 · {wb.eyebrow ?? "Problem & Intuition"} · {project.pillar}
                </p>
                <h2 className="mt-1.5 max-w-4xl text-2xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12] [@media(max-height:780px)]:text-2xl [@media(max-height:780px)]:lg:text-3xl">
                  {wb.impactHeadline}
                </h2>
              </div>

              {/* Before -> After Visual Contrast Strip */}
              <div className="grid items-stretch gap-4 md:grid-cols-11">
                <div className="flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] md:col-span-5">
                  <div className="h-[3px] w-full shrink-0 bg-[var(--danger)]" />
                  <div className="flex flex-1 flex-col justify-between p-4 [@media(max-height:780px)]:p-3.5">
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--danger)]">
                      Before · {vis.beforeAfter.beforeLabel}
                    </p>
                    <p className="mt-2 font-mono text-xl font-bold tracking-tight text-[var(--ink)] min-[390px]:text-2xl lg:text-3xl [@media(max-height:780px)]:text-2xl">
                      {vis.beforeAfter.beforeValue}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base [@media(max-height:780px)]:text-sm">
                      {vis.beforeAfter.beforeNote}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-center md:col-span-1">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] font-mono text-lg font-bold text-[var(--ink-muted)]"
                  >
                    <span className="md:hidden">↓</span>
                    <span className="hidden md:inline">→</span>
                  </span>
                </div>

                <div className="flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] md:col-span-5">
                  <div className="h-[3px] w-full shrink-0 bg-[var(--positive)]" />
                  <div className="flex flex-1 flex-col justify-between p-4 [@media(max-height:780px)]:p-3.5">
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--positive)]">
                      After · {vis.beforeAfter.afterLabel}
                    </p>
                    <p className="mt-2 font-mono text-xl font-bold tracking-tight text-[var(--ink)] min-[390px]:text-2xl lg:text-3xl [@media(max-height:780px)]:text-2xl">
                      {vis.beforeAfter.afterValue}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base [@media(max-height:780px)]:text-sm">
                      {vis.beforeAfter.afterNote}
                    </p>
                  </div>
                </div>
              </div>

              {/* Worked Example Trace (avoids duplicating Slide 3's 4-stage pipeline) */}
              {project.walkthrough ? (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 [@media(max-height:780px)]:p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                      Worked Example · {project.walkthrough.label}
                    </p>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      {wb.scaleOrScope}
                    </span>
                  </div>
                  <p className="mt-2 rounded bg-[var(--surface-subtle)] px-3 py-2 font-mono text-xs text-[var(--ink)]">
                    {project.walkthrough.sample}
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {project.walkthrough.steps.map((step, idx) => (
                      <p key={step} className="text-sm leading-relaxed text-[var(--ink-muted)]">
                        <span className="mr-1.5 font-mono text-xs font-semibold text-[var(--ink)]">
                          0{idx + 1}
                        </span>
                        {step}
                      </p>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      System Breakdown
                    </p>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      {wb.scaleOrScope}
                    </span>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {vis.whiteboardNodes.map((node, idx) => (
                      <div
                        key={node.step}
                        className="relative flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 [@media(max-height:780px)]:p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-semibold text-[var(--ink-muted)]">
                            STEP {node.step}
                          </span>
                          {arch.layout === "pipeline" && idx < vis.whiteboardNodes.length - 1 && (
                            <span
                              aria-hidden="true"
                              className="hidden font-mono text-sm font-bold text-[var(--ink-muted)] lg:inline"
                            >
                              →
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-base font-semibold tracking-tight text-[var(--ink)]">
                          {node.title}
                        </p>
                        <span className="mt-2.5 inline-flex w-fit rounded bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--ink)]">
                          {node.anchor}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* BEAT 02: Single-Viewport Focused Interactive Evidence */}
          {slideIndex === 1 && (
            <div className="space-y-4 [@media(max-height:780px)]:space-y-2.5">
              <div>
                <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
                  02 · {evidence.eyebrow}
                </p>
                <h2 className="mt-1 max-w-4xl text-xl font-semibold leading-[1.18] tracking-tight text-[var(--ink)] sm:text-2xl lg:text-3xl [@media(max-height:780px)]:text-xl [@media(max-height:780px)]:lg:text-2xl">
                  {evidence.assertionTitle}
                </h2>
              </div>
              <InteractiveWidget widget={project.interactiveWidget} mode="deck" />
            </div>
          )}

          {/* BEAT 03: Interactive Layered Architecture */}
          {slideIndex === 2 && (
            <div className="space-y-5 [@media(max-height:780px)]:space-y-3.5">
              <div>
                <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
                  03 · {arch.eyebrow ?? "System Architecture"} · {arch.layers.length}{" "}
                  {arch.layout === "pipeline" ? "Pipeline Stages" : "Coordination Boundaries"}
                </p>
                <h2 className="mt-1.5 max-w-4xl text-2xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-3xl lg:text-4xl [@media(max-height:780px)]:text-2xl [@media(max-height:780px)]:lg:text-3xl">
                  {arch.assertionTitle}
                </h2>
              </div>
              <LayeredArchitecture layers={arch.layers} layout={arch.layout} />
            </div>
          )}

          {/* BEAT 04: Color-Coded Visual Decision Matrix */}
          {slideIndex === 3 && (
            <div className="space-y-6 [@media(max-height:780px)]:space-y-3">
              <div>
                <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
                  04 · {tradeoffs.eyebrow ?? "Design Decision Matrix"}
                </p>
                <h2 className="mt-1.5 max-w-4xl text-2xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-3xl lg:text-4xl [@media(max-height:780px)]:text-2xl [@media(max-height:780px)]:lg:text-[1.75rem]">
                  {tradeoffs.assertionTitle}
                </h2>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]">
                      <th className="px-5 py-3.5 font-semibold [@media(max-height:780px)]:px-4 [@media(max-height:780px)]:py-2">Candidate Option</th>
                      {vis.matrixColumns.map((col) => (
                        <th key={col} className="px-5 py-3.5 font-semibold [@media(max-height:780px)]:px-4 [@media(max-height:780px)]:py-2">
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
                          style={{
                            backgroundColor: isChosen ? "var(--accent-soft)" : "transparent",
                          }}
                        >
                          <td className="px-5 py-4 [@media(max-height:780px)]:px-4 [@media(max-height:780px)]:py-2">
                            <div className="flex items-center gap-2.5">
                              <span
                                className="rounded px-2 py-0.5 font-mono text-xs font-semibold uppercase"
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
                              <span className="text-sm font-semibold text-[var(--ink)] sm:text-base [@media(max-height:780px)]:text-sm">
                                {row.option}
                              </span>
                            </div>
                          </td>
                          {row.cells.map((cell, cellIdx) => {
                            const badge = matrixCellBadge(cell.verdict);
                            return (
                              <td key={`${row.option}-${cellIdx}`} className="px-5 py-4 [@media(max-height:780px)]:px-4 [@media(max-height:780px)]:py-2">
                                <span className="inline-flex items-center gap-2 text-sm text-[var(--ink)] sm:text-base [@media(max-height:780px)]:text-sm">
                                  <span
                                    aria-hidden="true"
                                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold"
                                    style={{
                                      backgroundColor: badge.bg,
                                      color: badge.color,
                                    }}
                                  >
                                    {badge.glyph}
                                  </span>
                                  <span className="font-medium">{cell.label}</span>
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

              <div className="rounded-r-lg border-l-2 border-[var(--positive)] bg-[var(--positive-soft)] px-5 py-3.5 [@media(max-height:780px)]:py-2.5">
                <p className="max-w-[65ch] text-sm font-medium leading-relaxed text-[var(--ink)] sm:text-base [@media(max-height:780px)]:text-sm">
                  <strong className="font-mono text-xs uppercase tracking-wider text-[var(--positive)]">
                    Decision:{" "}
                  </strong>
                  {tradeoffs.verdict}
                </p>
              </div>
            </div>
          )}

          {/* BEAT 05: Visual 3-Stage Failure Mode Audit Pipeline */}
          {slideIndex === 4 && (
            <div className="space-y-6 [@media(max-height:780px)]:space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--danger)]">
                    05 · Failure Mode Audit
                  </p>
                  <h2 className="mt-1.5 max-w-4xl text-2xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-3xl lg:text-4xl [@media(max-height:780px)]:text-2xl [@media(max-height:780px)]:lg:text-3xl">
                    {audit.assertionTitle}
                  </h2>
                </div>
                <span className="shrink-0 rounded-lg border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2 font-mono text-sm font-semibold text-[var(--danger)]">
                  {audit.deltaBadge}
                </span>
              </div>

              <div className="grid gap-5 lg:grid-cols-3">
                {vis.auditSteps.map((step, idx) => {
                  const tone =
                    idx === 0
                      ? { top: "var(--border-strong)", color: "var(--ink-muted)", glyph: "01" }
                      : idx === 1
                        ? { top: "var(--danger)", color: "var(--danger)", glyph: "02" }
                        : { top: "var(--positive)", color: "var(--positive)", glyph: "03" };
                  return (
                    <div
                      key={step.label}
                      className="flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]"
                    >
                      <div className="h-[3px] w-full shrink-0" style={{ backgroundColor: tone.top }} />
                      <div className="flex flex-1 flex-col justify-between p-5 [@media(max-height:780px)]:p-4">
                        <div>
                          <div className="flex items-center justify-between">
                            <p
                              className="font-mono text-xs font-semibold uppercase tracking-wider"
                              style={{ color: tone.color }}
                            >
                              {tone.glyph} · {step.label}
                            </p>
                            {idx < 2 && (
                              <span
                                aria-hidden="true"
                                className="hidden font-mono text-base font-bold text-[var(--ink-muted)] lg:inline"
                              >
                                →
                              </span>
                            )}
                          </div>
                          <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
                            {step.stat}
                          </p>
                        </div>
                        <p className="mt-4 text-sm leading-relaxed text-[var(--ink)] sm:text-base">
                          {step.summary}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* BEAT 06: 3 Stat-Anchored Takeaway Tiles + Verification CTA */}
          {slideIndex === 5 && (
            <div className="space-y-6 [@media(max-height:780px)]:space-y-4">
              <div>
                <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
                  06 · Summary &amp; Source
                </p>
                <h2 className="mt-1.5 max-w-4xl text-2xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-3xl lg:text-4xl [@media(max-height:780px)]:text-2xl [@media(max-height:780px)]:lg:text-3xl">
                  {takeHome.assertionTitle}
                </h2>
              </div>

              <div className="grid gap-5 lg:grid-cols-3">
                {vis.takeawayTiles.map((tile) => (
                  <div
                    key={tile.label}
                    className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 [@media(max-height:780px)]:p-4"
                  >
                    <div>
                      <p className="font-mono text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
                        {tile.stat}
                      </p>
                      <p className="mt-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                        {tile.label}
                      </p>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--ink)] sm:text-base">
                      {tile.caption}
                    </p>
                  </div>
                ))}
              </div>

              {takeHome.repoAccess === "public" ? (
                <div className="grid gap-4 lg:grid-cols-12 lg:items-center">
                  <div className="min-w-0 lg:col-span-8">
                    <CopyCommand command={project.cliCommand} label="Run locally" />
                  </div>
                  <div className="flex flex-wrap items-center justify-start gap-3 lg:col-span-4 lg:justify-end">
                    {project.liveAppPath && (
                      <Link
                        href={project.liveAppPath}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--border-strong)]"
                      >
                        Interactive App →
                      </Link>
                    )}
                    {!project.liveAppPath && project.externalLiveUrl && (
                      <a
                        href={project.externalLiveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--border-strong)]"
                      >
                        Live App ↗
                      </a>
                    )}
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--solid-ink)] transition-colors hover:bg-[var(--accent-hover)]"
                    >
                      Source on GitHub ↗
                    </a>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      University Coursework Policy
                    </p>
                    <p className="mt-1 max-w-[62ch] text-sm leading-relaxed text-[var(--ink)] sm:text-base">
                      {takeHome.privateAccessNote ??
                        "Source repositories stay private per professor policy, while aggregate timings and architecture notes are interactive here."}
                    </p>
                  </div>
                  {takeHome.privateNotePath && (
                    <Link
                      href={takeHome.privateNotePath}
                      className="shrink-0 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--solid-ink)] transition-colors hover:bg-[var(--accent-hover)]"
                    >
                      Read Architecture Note →
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}
          </div>
        </div>

        {/* Area B: Responsive Speaker Notes (<xl: Docked Bottom Sheet above Footer; xl+: Coplanar Right Rail) */}
        {showNotes && (
          <aside
            id="slide-speaker-notes"
            aria-labelledby="speaker-notes-heading"
            className="col-start-1 row-start-2 flex max-h-[32dvh] min-h-0 flex-col border-t border-[var(--border-strong)] bg-[var(--surface-subtle)] [@media(max-height:780px)]:max-h-[26dvh] xl:col-start-2 xl:row-start-1 xl:row-span-2 xl:max-h-none xl:border-t-0 xl:border-l xl:border-[var(--border)]"
          >
            <div className="shrink-0 border-b border-[var(--border)] px-4 py-2.5 sm:px-6 xl:px-5">
              <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 xl:max-w-none">
                <h3
                  id="speaker-notes-heading"
                  className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]"
                >
                  Speaker Notes · 0{slideIndex + 1} / 0{SLIDE_BEATS.length}
                </h3>
                <button
                  type="button"
                  onClick={onToggleNotes}
                  aria-label="Hide speaker notes"
                  className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                >
                  Hide (N)
                </button>
              </div>
            </div>

            <div
              ref={notesBodyRef}
              className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-6 xl:px-5 xl:py-4 xl:pb-[max(1rem,env(safe-area-inset-bottom))]"
            >
              <div className="mx-auto w-full max-w-6xl space-y-2.5 xl:max-w-none">
                <p className="font-mono text-xs font-medium text-[var(--ink-muted)]">
                  {beat.title}
                </p>
                <ul className="max-w-[65ch] list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--ink)]">
                  {speakerNotes.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>
        )}

        {/* Area C: Symmetrically Centered Bottom Slide Controls (locked to Stage's max-w-6xl axis) */}
        <footer
          className={`@container col-start-1 border-t border-[var(--border)] bg-[var(--bg)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8 [@media(max-height:780px)]:pt-2 ${
            showNotes ? "row-start-3 xl:row-start-2" : "row-start-2"
          }`}
        >
          <div className="mx-auto grid w-full max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => onSelectSlide(Math.max(0, slideIndex - 1))}
              disabled={slideIndex === 0}
              className="justify-self-start whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] disabled:opacity-40"
            >
              <span className="sm:hidden">← Prev</span>
              <span className="hidden sm:inline">← Previous</span>
            </button>

            <div className="flex items-center justify-center">
              <span className="font-mono text-xs font-medium text-[var(--ink-muted)] @[430px]:hidden">
                0{slideIndex + 1} / 0{SLIDE_BEATS.length}
              </span>

              <nav
                aria-label="Slides"
                className="hidden flex-wrap items-center justify-center gap-1 @[430px]:flex sm:gap-1.5"
              >
                {SLIDE_BEATS.map((item, index) => {
                  const active = index === slideIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`Slide ${index + 1}: ${item.title}`}
                      aria-current={active ? "step" : undefined}
                      onClick={() => onSelectSlide(index)}
                      className={`rounded-md px-2 py-1 font-mono text-xs font-medium transition-colors sm:px-2.5 ${
                        active
                          ? "bg-[var(--surface)] text-[var(--ink)]"
                          : "text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                      }`}
                      style={{
                        boxShadow: active ? "inset 0 0 0 1px var(--border-strong)" : "none",
                      }}
                    >
                      <span className="hidden @[940px]:inline">{item.shortLabel}</span>
                      <span className="@[940px]:hidden">0{index + 1}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center justify-end gap-3 justify-self-end">
              <span className="hidden whitespace-nowrap font-mono text-xs text-[var(--ink-muted)] @[1180px]:inline">
                ←/→ · 1-6 · N · Esc
              </span>
              <button
                type="button"
                onClick={() => onSelectSlide(Math.min(SLIDE_BEATS.length - 1, slideIndex + 1))}
                disabled={slideIndex === SLIDE_BEATS.length - 1}
                className="shrink-0 whitespace-nowrap rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-[var(--solid-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
