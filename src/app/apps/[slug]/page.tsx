import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyCommand } from "@/components/CopyCommand";
import { InteractiveWidget } from "@/components/InteractiveWidget";
import { ALL_PROJECTS, getProjectBySlug } from "@/lib/projects";

const APP_DESCRIPTIONS: Record<string, string> = {
  "job-posting-classifier":
    "Inspect test and future temporal F1 scores with 95% bootstrap intervals, probe the fitted B-spline years curve, and audit 10-bin probability calibration across 4,104 future postings.",
  "drive-fleet-reliability":
    "Compare unsupervised ECOD over five SMART counters against counter sum ranking across 0.1%, 0.5%, and 1.0% monthly review budgets on the held-out year (Q3 2025 to Q2 2026), and inspect the 23-model parity cluster and retirement wave.",
  tagmeme:
    "Browser port scoring 11 of tagmeme's 14 structural and punctuation features in milliseconds with no LLM calls (the Python/spaCy CLI and MCP engine add 3 dependency parse features). Select Surface-only edit to trigger the anti-gaming referee live.",
  "agent-patch-features":
    "Switch across issue-grouped, leave one repository out, leave one agent out, and 68-positive sensitivity splits to inspect paired 95% bootstrap intervals against simple patch churn.",
  "rey-and-finn-apothecary":
    "Explore the online preference discovery race across four shifting seasons and five seeds, inspect the neural plasticity ablation over 16 weeks, and audit all five SQLite WAL concurrency storms.",
};

export function generateStaticParams(): Array<{ slug: string }> {
  return ALL_PROJECTS.filter((project) => Boolean(project.liveAppPath)).map((project) => ({
    slug: project.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project || !project.liveAppPath) {
    return { title: "App Not Found" };
  }
  return {
    title: `${project.title} - Interactive Explorer`,
    description: APP_DESCRIPTIONS[project.slug] ?? project.oneLineSummary,
  };
}

export default async function InteractiveAppPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project || !project.liveAppPath) {
    notFound();
  }

  const sourceUrl = `${project.githubUrl}/blob/main/${project.keySourcePath}`;

  return (
    <div className="space-y-12">
      <header className="space-y-4 border-b border-[var(--border)] pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--ink-muted)]">
          <Link href="/apps/" className="font-mono text-xs transition-colors hover:text-[var(--ink)]">
            ← All Apps
          </Link>
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <Link
              href={`/projects/${project.slug}/`}
              className="transition-colors hover:text-[var(--ink)] hover:underline"
            >
              Case Study
            </Link>
            <Link
              href={`/projects/${project.slug}/?present=1`}
              className="font-semibold text-[var(--accent)] hover:underline"
            >
              Slide Deck
            </Link>
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] hover:underline"
            >
              Source: {project.keySourcePath} ↗
            </a>
          </div>
        </div>

        <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-4xl">
          {project.title}
        </h1>
        <p className="max-w-[65ch] text-base leading-relaxed text-[var(--ink)]">
          {APP_DESCRIPTIONS[project.slug] ?? project.oneLineSummary}
        </p>
      </header>

      <section aria-labelledby="workspace-heading">
        <h2 id="workspace-heading" className="sr-only">
          Interactive Explorer
        </h2>
        <InteractiveWidget widget={project.interactiveWidget} mode="full" />
      </section>

      <footer className="space-y-4 border-t border-[var(--border)] pt-8">
        <div className="max-w-3xl">
          <CopyCommand
            command={project.cliCommand}
            label={`Run ${project.slug} locally`}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
          <Link
            href={`/projects/${project.slug}/`}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            Read full case study →
          </Link>
          <Link
            href={`/projects/${project.slug}/?present=1`}
            className="text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
          >
            Open slide deck →
          </Link>
          <a
            href={project.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] hover:underline"
          >
            Source on GitHub ↗
          </a>
        </div>
      </footer>
    </div>
  );
}
