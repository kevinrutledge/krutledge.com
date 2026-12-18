import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_PROJECTS } from "@/lib/projects";
import {
  getAllEntries,
  getEngineeringNotes,
  getEntryBySlug,
  getWritingPosts,
  parseMarkdownDocument,
  renderMarkdownToHtml,
  splitArticleBlocks,
  stripArticleMarkers,
} from "@/lib/writing";

describe("writing pipeline", () => {
  it("parses frontmatter with Zod validation and renders GFM plus KaTeX math", async () => {
    const raw = [
      "---",
      'title: "Monotonicity Probes for Teacher Labels"',
      'takeaway: "A spline audit caught two mislabeled postings that raised predicted eligibility at 12 years."',
      'kind: "writing"',
      'category: "ML Evaluation"',
      'publishedAt: "2026-04-15"',
      "readingMinutes: 5",
      'repoUrl: "https://github.com/kevinrutledge/job-posting-classifier"',
      "---",
      "",
      "The log-odds drop is $\\Delta = -1.23$ between 5 and 6 years.",
      "",
      "| Split | F1 |",
      "| --- | --- |",
      "| Test | 0.955 |",
    ].join("\n");

    const parsed = await parseMarkdownDocument("monotonicity-probe", raw);
    expect(parsed.slug).toBe("monotonicity-probe");
    expect(parsed.kind).toBe("writing");
    expect(parsed.htmlBody).toContain("katex");
    expect(parsed.htmlBody).toContain("<table>");
  });

  it("rejects documents with missing required frontmatter fields", async () => {
    const broken = [
      "---",
      'title: "Incomplete Post"',
      "---",
      "Missing takeaway and date.",
    ].join("\n");

    await expect(parseMarkdownDocument("broken", broken)).rejects.toThrow();
  });

  it("renders standalone display math blocks deterministically", async () => {
    const html = await renderMarkdownToHtml("$$\nD_B = \\frac{1}{n}\\sum_i |z_i - \\mu_i|\n$$");
    expect(html).toContain("katex-display");
  });

  it("loads committed writing and notes sorted newest-first with zero KaTeX errors", async () => {
    const [posts, notes, all] = await Promise.all([
      getWritingPosts(),
      getEngineeringNotes(),
      getAllEntries(),
    ]);

    expect(posts.length).toBeGreaterThanOrEqual(2);
    expect(notes.length).toBeGreaterThanOrEqual(1);
    expect(all).toHaveLength(posts.length + notes.length);

    const repoUrls = new Set(ALL_PROJECTS.map((project) => project.githubUrl));
    for (let i = 0; i < all.length; i += 1) {
      const entry = all[i]!;
      expect(entry.htmlBody).not.toContain("katex-error");
      if (entry.repoUrl) {
        expect(repoUrls.has(entry.repoUrl), `Unknown repoUrl ${entry.repoUrl}`).toBe(true);
      }
      if (i > 0) {
        expect(all[i - 1]!.publishedAt.localeCompare(entry.publishedAt)).toBeGreaterThanOrEqual(0);
      }
    }

    const hit = await getEntryBySlug("writing", posts[0]!.slug);
    expect(hit?.title).toBe(posts[0]!.title);
    expect(await getEntryBySlug("notes", "does-not-exist")).toBeUndefined();
  });

  it("handles missing directories, ignores non-markdown files, and rejects section kind mismatches", async () => {
    const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), "kr-writing-test-"));
    try {
      expect(await getWritingPosts(tmpRoot)).toEqual([]);
      expect(await getEngineeringNotes(tmpRoot)).toEqual([]);

      await fs.mkdir(path.join(tmpRoot, "notes"), { recursive: true });
      await fs.writeFile(path.join(tmpRoot, "notes", "README.txt"), "ignored", "utf8");
      expect(await getEngineeringNotes(tmpRoot)).toEqual([]);

      await fs.writeFile(
        path.join(tmpRoot, "notes", "wrong-kind.md"),
        [
          "---",
          'title: "Mismatched"',
          'takeaway: "Declared writing inside notes directory."',
          'kind: "writing"',
          'category: "Test"',
          'publishedAt: "2026-04-15"',
          "readingMinutes: 2",
          "---",
          "Body",
        ].join("\n"),
        "utf8",
      );
      await expect(getEngineeringNotes(tmpRoot)).rejects.toThrow(/declares kind "writing"/);
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });

  it("splits :::diagram[...] and :::widget[...] markers into typed blocks and strips them for feeds", async () => {
    const markdown = [
      "Intro paragraph.",
      "",
      ":::diagram[mpi-barrier-skew]",
      "",
      "Middle paragraph.",
      "",
      ":::widget[systems-scaling]",
      "",
      "Closing paragraph.",
    ].join("\n");

    const html = await renderMarkdownToHtml(markdown);
    const blocks = splitArticleBlocks(html);
    expect(blocks.map((block) => block.type)).toEqual([
      "html",
      "diagram",
      "html",
      "widget",
      "html",
    ]);
    expect(blocks[1]).toEqual({ type: "diagram", id: "mpi-barrier-skew" });
    expect(blocks[3]).toEqual({ type: "widget", widget: "systems-scaling" });

    expect(() => splitArticleBlocks("<p>:::diagram[unknown-diagram]</p>")).toThrow();
    expect(() => splitArticleBlocks("<p>:::widget[unknown-widget]</p>")).toThrow();

    const cleaned = stripArticleMarkers(markdown);
    expect(cleaned).not.toContain(":::diagram");
    expect(cleaned).not.toContain(":::widget");
    expect(cleaned).toContain("Intro paragraph.");
    expect(cleaned).toContain("Closing paragraph.");
  });

  it("embeds at least one inline visual block in every committed writing entry and note", async () => {
    const entries = await getAllEntries();
    for (const entry of entries) {
      const blocks = splitArticleBlocks(entry.htmlBody);
      const visualBlocks = blocks.filter((block) => block.type !== "html");
      expect(
        visualBlocks.length,
        `${entry.slug} should include at least one inline diagram or widget`,
      ).toBeGreaterThanOrEqual(1);
    }
  });
});
