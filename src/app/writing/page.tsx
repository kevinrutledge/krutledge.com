import type { Metadata } from "next";
import { WritingIndexClient } from "@/components/WritingIndexClient";
import { getAllEntries } from "@/lib/writing";

export const metadata: Metadata = {
  title: "Writing & Field Notes",
  description:
    "Engineering essays, postmortems, and concise field notes on ML evaluation, deterministic stylometry, and distributed systems.",
};

export default async function WritingIndexPage() {
  const entries = await getAllEntries();
  const summaries = entries.map((entry) => ({
    slug: entry.slug,
    kind: entry.kind,
    title: entry.title,
    takeaway: entry.takeaway,
    category: entry.category,
    publishedAt: entry.publishedAt,
    readingMinutes: entry.readingMinutes,
  }));

  return (
    <div className="space-y-12">
      <header className="max-w-3xl space-y-4">
        <p className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
          Essays &amp; Field Notes
        </p>
        <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-5xl sm:leading-[1.1]">
          Writing
        </h1>
        <p className="max-w-[62ch] text-base leading-relaxed text-[var(--ink)]">
          Write-ups from debugging models, checking labels, and building distributed systems, with
          inline diagrams, live browser probes, and links straight to the source repos. Subscribe
          via{" "}
          <a href="/feed.xml" className="text-[var(--accent)] hover:underline">
            RSS
          </a>{" "}
          or{" "}
          <a href="/feed.json" className="text-[var(--accent)] hover:underline">
            JSON Feed
          </a>
          .
        </p>
      </header>

      <WritingIndexClient entries={summaries} />
    </div>
  );
}
