import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildJsonFeed,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRssXml,
  buildSitemapXml,
} from "@/lib/feeds";
import { ALL_PROJECTS } from "@/lib/projects";
import { getAllEntries } from "@/lib/writing";
import type { ProjectItem, WritingEntry } from "@/contracts/showcase";

const SAMPLE_PROJECTS: ProjectItem[] = [
  {
    slug: "job-posting-classifier",
    title: "job-posting-classifier",
    pillar: "ML Systems",
    oneLineSummary: "Distilled ONNX seniority classifier served on Kubernetes HPA.",
    headlineMetric: "95.5% F1",
    metricMeaning: "+6.4 F1 points over TF-IDF on hard postings.",
    stack: ["PyTorch", "ONNX", "FastAPI", "Kubernetes"],
    githubUrl: "https://github.com/kevinrutledge/job-posting-classifier",
    keySourcePath: "src/serve/",
    liveAppPath: "/apps/job-posting-classifier/",
    cliCommand: "uv run pytest",
    featured: true,
  },
];

const SAMPLE_POSTS: WritingEntry[] = [
  {
    slug: "monotonicity-probe-teacher-mislabels",
    title: "Why a B-Spline Probe Caught Teacher Mislabels & What It Fixed",
    takeaway: "Aggregate F1 hid a 9-to-12 year inversion until a bootstrap probe exposed 2 mislabeled postings.",
    kind: "writing",
    category: "ML Systems",
    publishedAt: "2026-12-16",
    readingMinutes: 4,
    repoUrl: "https://github.com/kevinrutledge/job-posting-classifier",
    markdownBody: "Measured 0.955 F1 on test rows.",
    htmlBody: "<p>Measured 0.955 F1 on test rows.</p>",
  },
];

describe("machine-readable feeds and llms.txt generators", () => {
  it("escapes XML entities in RSS 2.0 and emits canonical krutledge.com links", () => {
    const xml = buildRssXml("https://krutledge.com", SAMPLE_POSTS);

    expect(xml).toContain("<rss version=\"2.0\"");
    expect(xml).toContain("Mislabels &amp; What It Fixed");
    expect(xml).toContain("https://krutledge.com/writing/monotonicity-probe-teacher-mislabels/");
  });

  it("builds valid JSON Feed 1.1 payload", () => {
    const raw = buildJsonFeed("https://krutledge.com", SAMPLE_POSTS);
    const parsed = JSON.parse(raw) as { version: string; items: Array<{ id: string; url: string }> };

    expect(parsed.version).toBe("https://jsonfeed.org/version/1.1");
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0]?.url).toBe("https://krutledge.com/writing/monotonicity-probe-teacher-mislabels/");
  });

  it("builds llms.txt, llms-full.txt, and sitemap.xml covering projects, apps, and writing", () => {
    const llms = buildLlmsTxt("https://krutledge.com", SAMPLE_PROJECTS, SAMPLE_POSTS);
    const llmsFull = buildLlmsFullTxt("https://krutledge.com", SAMPLE_PROJECTS, SAMPLE_POSTS);
    const sitemap = buildSitemapXml("https://krutledge.com", SAMPLE_PROJECTS, SAMPLE_POSTS);

    expect(llms).toContain("# Kevin Rutledge");
    expect(llms).toContain("https://krutledge.com/projects/job-posting-classifier/");
    expect(llmsFull).toContain("Measured 0.955 F1 on test rows.");
    expect(sitemap).toContain("https://krutledge.com/apps/");
    expect(sitemap).toContain("https://krutledge.com/apps/job-posting-classifier/");
    expect(sitemap).toContain("https://krutledge.com/privacy/");
    expect(sitemap).toContain("https://krutledge.com/terms/");
    expect(sitemap).not.toContain("/explore/");
    expect(buildRssXml("https://krutledge.com", SAMPLE_POSTS)).not.toContain("/privacy/");
    expect(buildJsonFeed("https://krutledge.com", SAMPLE_POSTS)).not.toContain("/terms/");
  });

  it("escapes all XML entities, handles notes/trailing slashes/private coursework, and rewrites relative links", () => {
    const specialNote: WritingEntry = {
      slug: "distributed-note",
      title: `A < B & "C" 'D'`,
      takeaway: `Check <x> & "y"`,
      kind: "notes",
      category: `Systems & <Ops>`,
      publishedAt: "2026-12-16",
      readingMinutes: 3,
      markdownBody: "See [Project](/projects/tagmeme/) and [App](/apps/tagmeme/).",
      htmlBody: "<p>See project.</p>",
    };
    const privateProject = {
      ...SAMPLE_PROJECTS[0]!,
      slug: "coursework-project",
      title: "Coursework Project",
      liveAppPath: undefined,
      externalLiveUrl: "https://example.com/demo",
      takeHome: {
        repoAccess: "private-coursework" as const,
        privateNotePath: "/notes/distributed-note/",
      },
    };

    const rss = buildRssXml("https://krutledge.com/", [specialNote]);
    expect(rss).toContain("A &lt; B &amp; &quot;C&quot; &apos;D&apos;");
    expect(rss).toContain("https://krutledge.com/notes/distributed-note/");
    expect(rss).not.toContain("com//");
    expect(rss).not.toContain("Invalid Date");

    const json = JSON.parse(buildJsonFeed("https://krutledge.com/", [specialNote])) as {
      items: Array<{ url: string; content_text: string }>;
    };
    expect(json.items[0]?.url).toBe("https://krutledge.com/notes/distributed-note/");
    expect(json.items[0]?.content_text).toContain("https://krutledge.com/projects/tagmeme/");
    expect(json.items[0]?.content_text).toContain("https://krutledge.com/apps/tagmeme/");

    const llms = buildLlmsTxt("https://krutledge.com/", [privateProject], [specialNote]);
    expect(llms).toContain("Note: https://krutledge.com/notes/distributed-note/");
    expect(llms).toContain("App: https://example.com/demo");
    expect(llms).toContain("https://krutledge.com/notes/");
    expect(llms).toContain("https://krutledge.com/feed.xml");

    const llmsFull = buildLlmsFullTxt("https://krutledge.com/", [privateProject], [specialNote]);
    expect(llmsFull).toContain("https://krutledge.com/projects/tagmeme/");

    expect(() => JSON.parse(buildJsonFeed("https://krutledge.com", []))).not.toThrow();
    expect(buildSitemapXml("https://krutledge.com", [], [])).toContain("<urlset");
  });

  it("keeps committed public discovery artifacts byte-for-byte fresh with live projects and entries", async () => {
    const entries = await getAllEntries();
    const siteUrl = "https://krutledge.com";
    const expected: Record<string, string> = {
      "feed.xml": buildRssXml(siteUrl, entries),
      "feed.json": buildJsonFeed(siteUrl, entries),
      "llms.txt": buildLlmsTxt(siteUrl, ALL_PROJECTS, entries),
      "llms-full.txt": buildLlmsFullTxt(siteUrl, ALL_PROJECTS, entries),
      "sitemap.xml": buildSitemapXml(siteUrl, ALL_PROJECTS, entries),
    };

    for (const [filename, content] of Object.entries(expected)) {
      const committed = fs.readFileSync(path.join(process.cwd(), "public", filename), "utf8");
      expect(committed, `public/${filename} is stale; run npm run generate`).toBe(content);
    }
  });
});
