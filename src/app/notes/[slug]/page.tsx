import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "katex/dist/katex.min.css";
import { ArticleBody } from "@/components/ArticleBody";
import { getEngineeringNotes, getEntryBySlug } from "@/lib/writing";

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const notes = await getEngineeringNotes();
  return notes.map((note) => ({ slug: note.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const note = await getEntryBySlug("notes", slug);
  if (!note) {
    return { title: "Note Not Found" };
  }
  return {
    title: note.title,
    description: note.takeaway,
  };
}

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const note = await getEntryBySlug("notes", slug);
  if (!note) {
    notFound();
  }

  return (
    <article className="mx-auto max-w-3xl space-y-10">
      <header className="space-y-4 border-b border-[var(--border)] pb-8">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
          <Link href="/writing/" className="transition-colors hover:text-[var(--ink)]">
            ← Writing &amp; Field Notes
          </Link>
          <span>/</span>
          <span className="text-[var(--ink)]">{note.category}</span>
          <span>·</span>
          <span>{note.publishedAt}</span>
          <span>·</span>
          <span>{note.readingMinutes} min read</span>
        </div>

        <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-4xl">
          {note.title}
        </h1>

        <p className="max-w-[65ch] border-l-2 border-[var(--accent)] pl-4 text-lg leading-relaxed text-[var(--ink)]">
          {note.takeaway}
        </p>
      </header>

      <ArticleBody htmlBody={note.htmlBody} />

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-8 text-sm font-medium">
        <Link href="/writing/" className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline">
          ← All Writing &amp; Field Notes
        </Link>
        <div className="flex flex-wrap items-center gap-5">
          <Link
            href="/projects/distributed-systems-ml-scaling/"
            className="text-[var(--accent)] hover:underline"
          >
            Distributed Systems Case Study →
          </Link>
          <Link
            href="/projects/job-posting-classifier/"
            className="text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
          >
            ML Classifier Case Study →
          </Link>
        </div>
      </footer>
    </article>
  );
}
