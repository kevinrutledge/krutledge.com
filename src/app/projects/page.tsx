import type { Metadata } from "next";
import Link from "next/link";
import { ALL_PROJECTS } from "@/lib/projects";

export const metadata: Metadata = {
  title: "Projects & Case Studies",
  description:
    "Engineering case studies across hardware telemetry reliability, ML systems, distributed systems, MCP tooling, and full-stack platforms.",
};

export default function ProjectsPage() {
  return (
    <div className="space-y-14">
      <header className="max-w-3xl space-y-4">
        <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
          Case Studies
        </p>
        <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-5xl sm:leading-[1.1]">
          Projects &amp; Case Studies
        </h1>
        <p className="max-w-[62ch] text-base leading-relaxed text-[var(--ink)]">
          {ALL_PROJECTS.length} systems I built across ML serving, disk telemetry, stylometry,
          distributed training, game optimization, and a nonprofit web platform. Each write-up shows
          the live chart or tool early, walks through what broke when I pushed on the numbers, and
          includes a slide deck if you want a five-minute walkthrough.
        </p>
      </header>

      <div className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
        {ALL_PROJECTS.map((project, index) => (
          <article key={project.slug} className="grid gap-6 py-10 md:grid-cols-12">
            <div className="space-y-2 md:col-span-4">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                0{index + 1} · {project.pillar}
              </p>
              <p className="font-mono text-base font-semibold tabular-nums text-[var(--ink)]">
                {project.headlineMetric}
              </p>
              <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                {project.metricMeaning}
              </p>
            </div>

            <div className="space-y-4 md:col-span-8">
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)]">
                  <Link
                    href={`/projects/${project.slug}/`}
                    className="transition-colors hover:text-[var(--accent)]"
                  >
                    {project.title}
                  </Link>
                </h2>
                <p className="max-w-[65ch] text-[15px] leading-relaxed text-[var(--ink)]">
                  {project.takeaway}
                </p>
              </div>

              <p className="font-mono text-xs text-[var(--ink-muted)]">
                {project.stack.join(" · ")}
              </p>

              <div className="flex flex-wrap items-center gap-5 pt-1 text-sm font-medium">
                <Link
                  href={`/projects/${project.slug}/`}
                  className="font-semibold text-[var(--accent)] hover:underline"
                >
                  Case study →
                </Link>
                <Link
                  href={`/projects/${project.slug}/?present=1`}
                  className="text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
                >
                  Slide deck
                </Link>
                {project.liveAppPath && (
                  <Link
                    href={project.liveAppPath}
                    className="text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
                  >
                    Interactive app →
                  </Link>
                )}
                {project.externalLiveUrl && (
                  <a
                    href={project.externalLiveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
                  >
                    Live app ↗
                  </a>
                )}
                {project.takeHome.repoAccess === "public" ? (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline"
                  >
                    Source ↗
                  </a>
                ) : (
                  project.takeHome.privateNotePath && (
                    <Link
                      href={project.takeHome.privateNotePath}
                      className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline"
                    >
                      Architecture note →
                    </Link>
                  )
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
