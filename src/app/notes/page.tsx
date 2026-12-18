import type { Metadata } from "next";
import Link from "next/link";
import { getEngineeringNotes } from "@/lib/writing";

export const metadata: Metadata = {
  title: "Field Notes",
  description:
    "Short technical notes connecting distributed systems primitives, ML operations, and experimental findings.",
};

export default async function NotesIndexPage() {
  const notes = await getEngineeringNotes();

  return (
    <div className="space-y-12">
      <header className="max-w-3xl space-y-4">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
          <Link href="/writing/" className="transition-colors hover:text-[var(--ink)]">
            ← All Writing &amp; Field Notes
          </Link>
          <span>/</span>
          <span className="uppercase tracking-widest text-[var(--ink)]">Field Notes</span>
        </div>
        <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-5xl sm:leading-[1.1]">
          Field Notes
        </h1>
        <p className="max-w-[62ch] text-base leading-relaxed text-[var(--ink)]">
          Short field notes from building distributed systems from scratch and watching the same
          barrier, retry, and recovery bugs show up again in ML training and serving.
        </p>
      </header>

      <div className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
        {notes.map((note) => (
          <article key={note.slug} className="py-8">
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[var(--ink-muted)]">
              <span className="text-[var(--ink)]">{note.category}</span>
              <span>·</span>
              <span className="tabular-nums">{note.publishedAt}</span>
              <span>·</span>
              <span>{note.readingMinutes} min read</span>
            </div>
            <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-[var(--ink)]">
              <Link href={`/notes/${note.slug}/`} className="transition-colors hover:text-[var(--accent)]">
                {note.title}
              </Link>
            </h2>
            <p className="mt-2.5 max-w-[65ch] text-[15px] leading-relaxed text-[var(--ink-muted)]">
              {note.takeaway}
            </p>
            <div className="mt-3">
              <Link href={`/notes/${note.slug}/`} className="text-sm font-semibold text-[var(--accent)] hover:underline">
                Read note →
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
