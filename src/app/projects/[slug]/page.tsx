import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "katex/dist/katex.min.css";
import { CopyCommand } from "@/components/CopyCommand";
import { CaseStudyView } from "@/components/CaseStudyView";
import { renderInlineMathText, renderLatexToHtml } from "@/lib/math";
import { ALL_PROJECTS } from "@/lib/projects";

export function generateStaticParams(): Array<{ slug: string }> {
  return ALL_PROJECTS.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = ALL_PROJECTS.find((item) => item.slug === slug);
  if (!project) {
    return { title: "Project Not Found" };
  }
  return {
    title: project.title,
    description: project.oneLineSummary,
  };
}

const COMPANION_WRITING: Record<string, { href: string; label: string }> = {
  "job-posting-classifier": {
    href: "/writing/monotonicity-probe-teacher-mislabels/",
    label: "Read companion essay: Monotonicity Probe & Teacher Mislabels →",
  },
  tagmeme: {
    href: "/writing/deterministic-stylometry-mcp/",
    label: "Read companion essay: Deterministic Stylometry & MCP →",
  },
  "distributed-systems-ml-scaling": {
    href: "/notes/distributed-sgd-to-k8s-serving/",
    label: "Read companion field note: Distributed SGD to K8s Serving →",
  },
};

export default async function ProjectCaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const projectIndex = ALL_PROJECTS.findIndex((item) => item.slug === slug);
  const project = projectIndex >= 0 ? ALL_PROJECTS[projectIndex] : undefined;
  if (!project) {
    notFound();
  }
  const nextProject = ALL_PROJECTS[(projectIndex + 1) % ALL_PROJECTS.length]!;
  const companionWriting = COMPANION_WRITING[project.slug];
  const renderedFormula = project.keyFormula
    ? {
        label: project.keyFormula.label,
        formulaHtml: renderLatexToHtml(project.keyFormula.latex, true),
        attributionHtml: renderInlineMathText(project.keyFormula.attribution),
        symbolsHtml: project.keyFormula.symbols?.map((item) => renderInlineMathText(item)),
        derivation: project.keyFormula.derivation
          ? {
              summary: project.keyFormula.derivation.summary,
              stepsHtml: project.keyFormula.derivation.steps.map((step) =>
                renderInlineMathText(step),
              ),
            }
          : undefined,
      }
    : undefined;
  const renderedDetailItems = project.technicalDetails?.items.map((item) =>
    renderInlineMathText(item),
  );

  return (
    <article className="space-y-10">
      <header className="space-y-6 border-b border-[var(--border)] pb-10">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <Link href="/projects/" className="text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]">
            ← All Projects
          </Link>
          <span className="text-[var(--border-strong)]">/</span>
          <span className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 font-semibold text-[var(--ink)]">
            {project.pillar}
          </span>
          <span className="ml-auto hidden font-mono text-xs text-[var(--ink-muted)] sm:inline">
            Press <kbd className="rounded border border-[var(--border)] px-1.5 py-0.5 text-[var(--ink)]">P</kbd> for Slide Deck
          </span>
        </div>

        <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-5xl sm:leading-[1.1]">
          {project.title}
        </h1>

        <p className="max-w-2xl text-lg leading-relaxed text-[var(--ink)]">
          {project.takeaway}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href={`/projects/${project.slug}/?present=1`}
            replace
            scroll={false}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--solid-ink)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            Open Slide Deck →
          </Link>
          {project.liveAppPath && (
            <Link
              href={project.liveAppPath}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--border-strong)]"
            >
              Interactive App →
            </Link>
          )}
          {project.externalLiveUrl && (
            <a
              href={project.externalLiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--border-strong)]"
            >
              Live App ↗
            </a>
          )}
          {project.takeHome.repoAccess === "public" ? (
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2 py-2 text-sm font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] hover:underline"
            >
              Source on GitHub ↗
            </a>
          ) : (
            project.takeHome.privateNotePath && (
              <Link
                href={project.takeHome.privateNotePath}
                className="px-2 py-2 text-sm font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] hover:underline"
              >
                Architecture Note →
              </Link>
            )
          )}
        </div>

        <div className="pt-4">
          <div className="min-w-0 border-t-2 border-[var(--border-strong)] pt-3.5">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Headline Result
            </p>
            <p className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[var(--ink)]">
              {project.headlineMetric}
            </p>
            <p className="mt-1.5 max-w-[65ch] text-sm leading-relaxed text-[var(--ink-muted)]">
              {project.metricMeaning}
            </p>
            {project.takeHome.repoAccess !== "public" && (
              <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-[var(--ink-muted)]">
                {project.takeHome.privateAccessNote ??
                  "Coursework repositories stay private per professor policy, so aggregate timings and failure boundaries are interactive below."}
              </p>
            )}
          </div>
        </div>
      </header>

      <CaseStudyView
        project={project}
        renderedFormula={renderedFormula}
        renderedDetailItems={renderedDetailItems}
      />

      <footer className="space-y-8 border-t border-[var(--border)] pt-10">
        {/* Band 1: Reproduce & Current-Project Links */}
        <div className="space-y-4">
          {project.takeHome.repoAccess === "public" && (
            <div className="max-w-3xl">
              <CopyCommand command={project.cliCommand} label="Run locally" />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
            {project.liveAppPath && (
              <Link
                href={project.liveAppPath}
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Open interactive app →
              </Link>
            )}
            {!project.liveAppPath && project.externalLiveUrl && (
              <a
                href={project.externalLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Open live app ↗
              </a>
            )}
            {project.takeHome.repoAccess === "public" && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
              >
                Source on GitHub ↗
              </a>
            )}
            {companionWriting && (
              <Link
                href={companionWriting.href}
                className="text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] hover:underline"
              >
                {companionWriting.label}
              </Link>
            )}
          </div>
        </div>

        {/* Band 2: Sequential Portfolio Pagination */}
        <nav
          aria-label="Case study pagination"
          className="flex flex-col gap-5 border-t border-[var(--border)] pt-6 sm:flex-row sm:items-end sm:justify-between"
        >
          <Link
            href="/projects/"
            className="group space-y-1 text-left"
          >
            <span className="block font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]">
              Portfolio
            </span>
            <span className="block text-sm font-semibold text-[var(--ink-muted)] transition-colors group-hover:text-[var(--ink)]">
              ← All Case Studies
            </span>
          </Link>

          <Link
            href={`/projects/${nextProject.slug}/`}
            className="group space-y-1 text-left sm:text-right"
          >
            <span className="block font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]">
              Next Case Study
            </span>
            <span className="block text-base font-semibold text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
              {nextProject.title} →
            </span>
          </Link>
        </nav>
      </footer>
    </article>
  );
}
