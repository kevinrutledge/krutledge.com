import Link from "next/link";
import { HeroPreview } from "@/components/HeroPreview";
import { ALL_PROJECTS, FEATURED_PROJECTS } from "@/lib/projects";
import { SITE_ROLE } from "@/lib/site";
import { getAllEntries } from "@/lib/writing";

interface GraduateCourseItem {
  readonly title: string;
  readonly detail?: string;
}

interface GraduateCourseGroup {
  readonly group: string;
  readonly items: readonly GraduateCourseItem[];
}

const GRADUATE_COURSES: readonly GraduateCourseGroup[] = [
  {
    group: "ML & Deep Learning",
    items: [
      { title: "Deep Learning" },
      {
        title: "Advanced Deep Learning",
        detail: "Transformers, Generative Models, and Reinforcement Learning",
      },
      { title: "Advanced Machine Learning" },
    ],
  },
  {
    group: "NLP, AI & Systems",
    items: [
      { title: "Natural Language Processing" },
      { title: "Computational Linguistics" },
      { title: "Artificial Intelligence" },
      { title: "Modern Software Engineering" },
    ],
  },
];

export default async function HomePage() {
  const recentEntries = (await getAllEntries()).slice(0, 3);

  return (
    <div className="space-y-24 sm:space-y-32">
      {/* Opening + Live Interactive Preview */}
      <section className="space-y-12">
        <div className="max-w-3xl space-y-5">
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
            {SITE_ROLE} · Cal Poly M.S. CS
          </p>
          <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] min-[375px]:text-4xl sm:text-5xl sm:leading-[1.1]">
            I build ML models, distributed systems, and the evaluation tools to test them.
          </h1>
          <p className="max-w-[62ch] text-lg leading-relaxed text-[var(--ink)]">
            I like working where machine learning meets systems engineering — calibrating
            classifiers, ranking failing drives from SMART telemetry, building deterministic NLP
            analyzers, and profiling MPI and Go consensus code. Every project below keeps its source
            repo, held-out metrics, and interactive browser tools open to inspect.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-sm font-semibold">
            <Link
              href="/apps/"
              className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-[var(--solid-ink)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              Interactive Apps
            </Link>
            <Link
              href="/projects/"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-[var(--ink)] transition-colors hover:border-[var(--border-strong)]"
            >
              Case Studies
            </Link>
            <Link
              href="/writing/"
              className="px-2 py-2 text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] hover:underline"
            >
              Writing
            </Link>
            <a
              href="https://github.com/kevinrutledge"
              target="_blank"
              rel="noopener noreferrer"
              className="px-2 py-2 text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] hover:underline"
            >
              GitHub ↗
            </a>
            <a
              href="https://www.linkedin.com/in/kevin-s-rutledge"
              target="_blank"
              rel="noopener noreferrer"
              className="px-2 py-2 text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] hover:underline"
            >
              LinkedIn ↗
            </a>
          </div>
        </div>

        <HeroPreview />
      </section>

      {/* Featured Projects */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="space-y-1">
            <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
              Selected Work
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
              Featured Projects
            </h2>
          </div>
          <Link
            href="/projects/"
            className="text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            All {ALL_PROJECTS.length} case studies →
          </Link>
        </div>

        <div className="divide-y divide-[var(--border)]">
          {FEATURED_PROJECTS.map((project, index) => (
            <article
              key={project.slug}
              className="grid gap-4 py-8 last:pb-0 md:grid-cols-12 md:items-baseline md:gap-6"
            >
              <div className="md:col-span-3">
                <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                  0{index + 1} · {project.pillar}
                </p>
                <p className="mt-1.5 font-mono text-base font-semibold tabular-nums text-[var(--ink)]">
                  {project.headlineMetric}
                </p>
              </div>

              <div className="space-y-2 md:col-span-6">
                <h3 className="text-lg font-semibold tracking-tight text-[var(--ink)]">
                  <Link
                    href={`/projects/${project.slug}/`}
                    className="transition-colors hover:text-[var(--accent)]"
                  >
                    {project.title}
                  </Link>
                </h3>
                <p className="max-w-[65ch] text-[15px] leading-relaxed text-[var(--ink)]">
                  {project.takeaway}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm font-medium md:col-span-3 md:justify-end">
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
                  Slides
                </Link>
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline"
                >
                  Source ↗
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Graduate Research & M.S. CS Coursework */}
      <section className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="space-y-1">
            <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
              Cal Poly · M.S. Computer Science (Thesis Track)
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
              Graduate Research &amp; Coursework
            </h2>
          </div>
          <Link
            href="/projects/agent-patch-features/"
            className="text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            Pilot study →
          </Link>
        </div>

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              M.S. Thesis Direction
            </p>
            <h3 className="text-lg font-semibold tracking-tight text-[var(--ink)]">
              Interpretable Failure Detection &amp; Model Attribution for Coding Agent Patches
            </h3>
            <p className="max-w-[65ch] text-[15px] leading-relaxed text-[var(--ink)]">
              Coding agents often pass a repository&apos;s existing tests while breaking behavior
              elsewhere, yet most detectors only return an opaque score. For my M.S. thesis, I am
              building on{" "}
              <Link href="/projects/tagmeme/" className="text-[var(--accent)] hover:underline">
                tagmeme
              </Link>{" "}
              and{" "}
              <Link
                href="/projects/agent-patch-features/"
                className="text-[var(--accent)] hover:underline"
              >
                agent-patch-features
              </Link>{" "}
              across SWE-bench and ImpossibleBench to test whether AST edits, diff shape, and agent
              trajectories separate patches that game tests or fail elsewhere in features a reviewer
              can inspect, measured directly against fine-tuned code encoders and LLM monitors.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:col-span-7">
            {GRADUATE_COURSES.map((bucket) => (
              <div
                key={bucket.group}
                className="space-y-3 border-l-2 border-[var(--border)] pl-4"
              >
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink)]">
                  {bucket.group}
                </p>
                <ul className="space-y-2.5 text-[15px] leading-snug text-[var(--ink)]">
                  {bucket.items.map((course) => (
                    <li key={course.title} className="space-y-0.5">
                      <p className="font-medium text-[var(--ink)]">{course.title}</p>
                      {course.detail && (
                        <p className="text-pretty text-xs leading-relaxed text-[var(--ink-muted)]">
                          {course.detail}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Writing & Field Notes */}
      <section className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="space-y-1">
            <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
              Technical Writing
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
              Essays &amp; Field Notes
            </h2>
          </div>
          <Link
            href="/writing/"
            className="text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            All writing &amp; notes →
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {recentEntries.map((entry) => {
            const href =
              entry.kind === "notes" ? `/notes/${entry.slug}/` : `/writing/${entry.slug}/`;
            return (
              <Link
                key={`${entry.kind}-${entry.slug}`}
                href={href}
                className="group flex flex-col justify-between space-y-4 border-l-2 border-[var(--border)] pl-4 transition-colors hover:border-[var(--accent)]"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between font-mono text-xs text-[var(--ink-muted)]">
                    <span className="uppercase text-[var(--ink)]">
                      {entry.kind === "notes" ? "Field Note" : entry.category}
                    </span>
                    <span className="tabular-nums">{entry.readingMinutes} min</span>
                  </div>
                  <h3 className="text-lg font-semibold leading-snug text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
                    {entry.title}
                  </h3>
                  <p className="text-[15px] leading-relaxed text-[var(--ink-muted)]">
                    {entry.takeaway}
                  </p>
                </div>
                <span className="text-sm font-semibold text-[var(--accent)]">
                  {entry.kind === "notes" ? "Read note →" : "Read essay →"}
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
