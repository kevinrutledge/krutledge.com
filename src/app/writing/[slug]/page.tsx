import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "katex/dist/katex.min.css";
import { ArticleBody } from "@/components/ArticleBody";
import { ALL_PROJECTS } from "@/lib/projects";
import { getEntryBySlug, getWritingPosts } from "@/lib/writing";

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const posts = await getWritingPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getEntryBySlug("writing", slug);
  if (!post) {
    return { title: "Article Not Found" };
  }
  return {
    title: post.title,
    description: post.takeaway,
  };
}

export default async function WritingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getEntryBySlug("writing", slug);
  if (!post) {
    notFound();
  }

  const companionProject = post.repoUrl
    ? ALL_PROJECTS.find((project) => project.githubUrl === post.repoUrl)
    : undefined;

  return (
    <article className="mx-auto max-w-3xl space-y-10">
      <header className="space-y-4 border-b border-[var(--border)] pb-8">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
          <Link href="/writing/" className="transition-colors hover:text-[var(--ink)]">
            ← All Writing
          </Link>
          <span>/</span>
          <span className="text-[var(--ink)]">{post.category}</span>
          <span>·</span>
          <span>{post.publishedAt}</span>
          <span>·</span>
          <span>{post.readingMinutes} min read</span>
        </div>

        <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-4xl">
          {post.title}
        </h1>

        <p className="max-w-[65ch] border-l-2 border-[var(--accent)] pl-4 text-lg leading-relaxed text-[var(--ink)]">
          {post.takeaway}
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-sm font-medium">
          {companionProject?.liveAppPath && (
            <Link href={companionProject.liveAppPath} className="text-[var(--accent)] hover:underline">
              Try interactive app →
            </Link>
          )}
          {companionProject && (
            <Link
              href={`/projects/${companionProject.slug}/`}
              className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline"
            >
              Case study →
            </Link>
          )}
          {post.repoUrl && (
            <a
              href={post.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline"
            >
              Source on GitHub ↗
            </a>
          )}
        </div>
      </header>

      <ArticleBody htmlBody={post.htmlBody} />

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-8 text-sm font-medium">
        <Link href="/writing/" className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline">
          ← All Writing &amp; Field Notes
        </Link>
        <div className="flex flex-wrap items-center gap-5">
          {companionProject?.liveAppPath && (
            <Link href={companionProject.liveAppPath} className="text-[var(--accent)] hover:underline">
              Open interactive probe →
            </Link>
          )}
          {companionProject && (
            <Link
              href={`/projects/${companionProject.slug}/?present=1`}
              className="text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
            >
              Slide deck →
            </Link>
          )}
        </div>
      </footer>
    </article>
  );
}
