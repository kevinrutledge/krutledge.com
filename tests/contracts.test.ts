import { describe, expect, it } from "vitest";
import {
  ClassifierShowcaseSchema,
  FleetShowcaseSchema,
  PatchEvalShowcaseSchema,
  ProjectCaseStudySchema,
  ProjectItemSchema,
  TagmemeShowcaseSchema,
  WritingFrontmatterSchema,
} from "@/contracts/showcase";

describe("showcase Zod contracts", () => {
  it("rejects classifier artifacts with unsupported schema versions", () => {
    const result = ClassifierShowcaseSchema.safeParse({
      schemaVersion: 99,
      models: [],
    });

    expect(result.success).toBe(false);
  });

  it("validates a minimal writing frontmatter record and rejects missing takeaways", () => {
    const valid = WritingFrontmatterSchema.safeParse({
      title: "Why a Monotonicity Probe Caught Teacher Mislabels",
      takeaway: "Aggregate F1 hid a 9-to-12 year inversion until a B-spline probe surfaced 2 mislabeled postings.",
      kind: "writing",
      category: "ML Systems",
      publishedAt: "2026-12-16",
      readingMinutes: 4,
      repoUrl: "https://github.com/kevinrutledge/job-posting-classifier",
    });
    expect(valid.success).toBe(true);

    const invalid = WritingFrontmatterSchema.safeParse({
      title: "Missing Takeaway",
      kind: "writing",
      category: "ML Systems",
      publishedAt: "2026-12-16",
      readingMinutes: 4,
    });
    expect(invalid.success).toBe(false);
  });

  it("validates project catalog entries with scannable metric meanings", () => {
    const parsed = ProjectItemSchema.parse({
      slug: "tagmeme",
      title: "tagmeme",
      pillar: "AI & MCP",
      oneLineSummary: "Measures mechanical prose deterministically in 4.1 ms over a read-only MCP server.",
      headlineMetric: "4.1 ms / draft",
      metricMeaning: "Zero LLM calls; flags surface-only edits and pinpoints exact sentences.",
      stack: ["Python", "spaCy", "MCP v2.3"],
      githubUrl: "https://github.com/kevinrutledge/tagmeme",
      keySourcePath: "src/tagmeme/mcp_server.py",
      liveAppPath: "/apps/tagmeme/",
      cliCommand: "uv run tagmeme score --profile profiles/technical-demo.json examples/heldout_contrast.md",
      featured: true,
    });

    expect(parsed.slug).toBe("tagmeme");
  });

  it("rejects tagmeme showcase artifacts missing profile feature stats", () => {
    const bad = TagmemeShowcaseSchema.safeParse({
      schemaVersion: 1,
      profileName: "technical-demo",
      featureStats: [],
      presets: [],
    });
    expect(bad.success).toBe(false);
  });

  it("rejects malformed dates, non-positive reading times, and incomplete fleet/patch/case-study artifacts", () => {
    expect(
      WritingFrontmatterSchema.safeParse({
        title: "Bad Date",
        takeaway: "Non-padded date should fail.",
        kind: "writing",
        category: "Systems",
        publishedAt: "2026-4-1",
        readingMinutes: 3,
      }).success,
    ).toBe(false);

    expect(
      WritingFrontmatterSchema.safeParse({
        title: "Impossible Calendar Date",
        takeaway: "Month 13 day 45 should fail ISO calendar validation.",
        kind: "writing",
        category: "Systems",
        publishedAt: "2026-13-45",
        readingMinutes: 3,
      }).success,
    ).toBe(false);

    expect(
      WritingFrontmatterSchema.safeParse({
        title: "Zero Minutes",
        takeaway: "Zero reading minutes should fail.",
        kind: "notes",
        category: "Systems",
        publishedAt: "2026-04-01",
        readingMinutes: 0,
      }).success,
    ).toBe(false);

    expect(FleetShowcaseSchema.safeParse({ schemaVersion: 1, byModel: [] }).success).toBe(false);
    expect(PatchEvalShowcaseSchema.safeParse({ schemaVersion: 1, models: [] }).success).toBe(false);
    expect(ProjectCaseStudySchema.safeParse({ slug: "incomplete" }).success).toBe(false);
  });
});
