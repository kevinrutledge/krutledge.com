import type { Metadata } from "next";
import Link from "next/link";
import { ALL_PROJECTS } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Interactive Apps",
  description:
    "Browser-based ML, telemetry, stylometry, and statistical evaluation apps computed from versioned repository artifacts.",
};

export default function AppsIndexPage() {
  const interactiveApps = ALL_PROJECTS.filter((project) => Boolean(project.liveAppPath));
  const externalApps = ALL_PROJECTS.filter(
    (project) => !project.liveAppPath && Boolean(project.externalLiveUrl),
  );

  return (
    <div className="space-y-14">
      <header className="max-w-3xl space-y-4">
        <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
          Browser Apps
        </p>
        <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-5xl sm:leading-[1.1]">
          Interactive Apps
        </h1>
        <p className="max-w-[62ch] text-base leading-relaxed text-[var(--ink)]">
          Interactive versions of my models and analyzers running directly in your browser on
          held-out repository outputs, so you can change disk review budgets, drag required years
          past 9 to see the label-noise bump, or trip tagmeme&apos;s anti-gaming referee live.
        </p>
      </header>

      <div className="grid gap-x-10 gap-y-12 md:grid-cols-2">
        {interactiveApps.map((project) => (
          <article
            key={project.slug}
            className="flex flex-col justify-between border-t border-[var(--border)] pt-6"
          >
            <div className="space-y-3">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                {project.pillar}
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)]">
                <Link
                  href={project.liveAppPath!}
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  {project.title}
                </Link>
              </h2>
              <p className="font-mono text-base font-semibold tabular-nums text-[var(--ink)]">
                {project.headlineMetric}
              </p>
              <p className="max-w-[60ch] text-[15px] leading-relaxed text-[var(--ink-muted)]">
                {project.oneLineSummary}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-5 pt-2 text-sm font-medium">
              <Link
                href={project.liveAppPath!}
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Open app →
              </Link>
              <Link
                href={`/projects/${project.slug}/?present=1`}
                className="text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
              >
                Slide deck
              </Link>
              <Link
                href={`/projects/${project.slug}/`}
                className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline"
              >
                Case study
              </Link>
            </div>
          </article>
        ))}

        {externalApps.map((project) => (
          <article
            key={project.slug}
            className="flex flex-col justify-between border-t border-[var(--border)] pt-6"
          >
            <div className="space-y-3">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                {project.pillar} · External App
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)]">
                <a
                  href={project.externalLiveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  {project.title} ↗
                </a>
              </h2>
              <p className="font-mono text-base font-semibold tabular-nums text-[var(--ink)]">
                {project.headlineMetric}
              </p>
              <p className="max-w-[60ch] text-[15px] leading-relaxed text-[var(--ink-muted)]">
                {project.oneLineSummary}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-5 pt-2 text-sm font-medium">
              <a
                href={project.externalLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Open live app ↗
              </a>
              <Link
                href={`/projects/${project.slug}/?present=1`}
                className="text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
              >
                Slide deck
              </Link>
              <Link
                href={`/projects/${project.slug}/`}
                className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline"
              >
                Case study
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
