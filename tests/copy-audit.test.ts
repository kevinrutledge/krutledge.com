import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_PROJECTS } from "../src/lib/projects.ts";

const ROOT = process.cwd();

function readText(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function collectMarkdownFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(full));
    } else if (entry.name.endsWith(".md")) {
      results.push(path.relative(ROOT, full));
    }
  }
  return results;
}

const STALE_IDENTITY_PATTERNS: readonly RegExp[] = [
  /ML Engineering,\s*Data Science/i,
  /Machine learning engineering,\s*data science/i,
  /\bData Scientist\b/i,
];

const AI_PROSE_TIC_PATTERNS: readonly RegExp[] = [
  /\bquietly\b/i,
  /\bsilently\b/i,
  /\bposing as\b/i,
  /\bmasquerading\b/i,
  /\bhonest (?:referee|diagnostic|baseline)\b/i,
  /\bhappy-path math\b/i,
  /\bfreeze into production weights\b/i,
];

describe("site identity single source of truth and copy quality audit", () => {
  it("centralizes site identity in src/lib/site.ts and wires metadata, feeds, and manifest to it", () => {
    const siteModule = readText("src/lib/site.ts");
    expect(siteModule).toContain('SITE_ROLE = "ML & Systems Engineer"');
    expect(siteModule).toContain('SITE_TITLE = "Kevin Rutledge | ML & Systems Engineer"');
    expect(siteModule).toContain('SITE_URL = "https://krutledge.com"');

    expect(readText("src/app/layout.tsx")).toContain("@/lib/site");
    expect(readText("src/lib/feeds.ts")).toContain("./site.ts");
    expect(readText("scripts/generate-brand-assets.ts")).toContain("../src/lib/site.ts");
    expect(readText("scripts/generate-artifacts.ts")).toContain("../src/lib/site.ts");
  });

  it("contains zero stale role or three-pillar title strings across metadata, feeds, and manifest", () => {
    const targets = [
      "src/app/layout.tsx",
      "src/lib/feeds.ts",
      "scripts/generate-brand-assets.ts",
      "public/manifest.webmanifest",
      "public/feed.xml",
      "public/feed.json",
      "public/llms.txt",
      "public/llms-full.txt",
    ];

    for (const file of targets) {
      const content = readText(file);
      for (const pattern of STALE_IDENTITY_PATTERNS) {
        expect(content, `${file} matched stale identity pattern ${pattern}`).not.toMatch(pattern);
      }
    }

    const manifest = JSON.parse(readText("public/manifest.webmanifest")) as { name: string };
    expect(manifest.name).toBe("Kevin Rutledge | ML & Systems Engineer");
    expect(readText("public/llms.txt")).toContain("ML & Systems Engineer");
  });

  it("contains zero flagged AI-prose tics across active site copy and markdown posts", () => {
    const markdownFiles = collectMarkdownFiles(path.join(ROOT, "content"));
    const proseTargets = [
      "src/app/page.tsx",
      "src/lib/projects.ts",
      "src/components/SystemsScalingPanel.tsx",
      "src/components/ArticleDiagrams.tsx",
      ...markdownFiles,
    ];

    for (const file of proseTargets) {
      const content = readText(file);
      for (const pattern of AI_PROSE_TIC_PATTERNS) {
        expect(content, `${file} matched AI-prose pattern ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("contains zero semicolons in markdown article prose", () => {
    const markdownFiles = collectMarkdownFiles(path.join(ROOT, "content"));
    expect(markdownFiles.length).toBeGreaterThanOrEqual(3);

    for (const file of markdownFiles) {
      const content = readText(file);
      // Strip fenced code and math blocks before scanning prose for semicolons.
      const proseOnly = content
        .replace(/```[\s\S]*?```/g, "")
        .replace(/\$\$[\s\S]*?\$\$/g, "");
      expect(proseOnly, `${file} should not use semicolons in prose`).not.toContain(";");
    }
  });

  it("avoids LLM hyphen-stacking chains, glued zero-X modifiers, and hyphenated numbered tiers in prose", () => {
    const markdownFiles = collectMarkdownFiles(path.join(ROOT, "content"));
    const proseTargets = [
      "src/app/page.tsx",
      "src/app/apps/[slug]/page.tsx",
      "src/components/ApothecaryExplorer.tsx",
      "src/lib/projects.ts",
      ...markdownFiles,
    ];

    const gluedShortcutPatterns: readonly RegExp[] = [
      /\bzero-(?:PyTorch|backend|DOM|error|noise|variance|LLM|cost)\b/i,
      /\b(?:rank-0|Grade-3|Rank-50|age-[0-9]+|iter-0)\b/i,
      /\b(?:gold-timed-out|100-billion-state|once-per-issue|contrast-to-target|away-from-target|leave-one-repo(?:sitory)?-out|leave-one-agent-out|structural-vs-surface|divisible-by-15|11-to-15-year|power-on-hour|point-of-no-return|1-to-1|before-and-after)\b/i,
      /\b(?:Zod-validated|content-hashed|restart-safe|demand-sized|drift-aware|shelf-filling|capacity-filling|cold-start|built-output|pixel-art|15-anchor|16-worker|5-scenario|4-season|5-seed|16-Week)\b/i,
      /\b(?:per-model parameter-free|parameter-free per-model|slot-aware online|lock-serialized|body-gated|cost-modeled|self-terminating)\b/i,
    ];

    for (const file of proseTargets) {
      const content = readText(file);
      for (const pattern of gluedShortcutPatterns) {
        expect(
          content,
          `${file} matched dense LLM hyphen-stacking pattern ${pattern}`,
        ).not.toMatch(pattern);
      }
    }

    const ALLOWED_SPEC_CHAINS = new Set([
      ...ALL_PROJECTS.map((project) => project.slug),
      "AES-256-GCM",
      "CVE-2025-29927",
      "bge-small-en-v1",
      "Qwen3-1.7B-4bit",
      "ettin-encoder-68m",
    ]);

    for (const file of markdownFiles) {
      const proseOnly = readText(file)
        .replace(/^publishedAt:.*$/gm, "")
        .replace(/^repoUrl:.*$/gm, "")
        .replace(/```[\s\S]*?```/g, "")
        .replace(/`[^`\n]+`/g, "")
        .replace(/\$\$[\s\S]*?\$\$/g, "")
        .replace(/:::[\w-]+\[[^\]]+\]/g, "")
        .replace(/\([^)]*\/[^)]*\)/g, "");

      const chains = proseOnly.match(/\b[A-Za-z0-9]+-[A-Za-z0-9]+-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*\b/g) ?? [];
      const offending = chains.filter((token) => !ALLOWED_SPEC_CHAINS.has(token));
      expect(offending, `${file} contains 3+ word hyphen chains in prose`).toEqual([]);
    }
  });

  it("keeps project card summaries scannable with active verbs instead of dense participial stacks", () => {
    for (const project of ALL_PROJECTS) {
      const summary = project.oneLineSummary;
      const wordCount = summary.trim().split(/\s+/).length;
      const hyphenatedWords = summary.match(/\b[A-Za-z0-9]+-[A-Za-z0-9]+\b/g) ?? [];

      expect(
        summary,
        `${project.slug} oneLineSummary uses LLM 'pairing/paired with' noun-stack glue`,
      ).not.toMatch(/\b(?:pairing|paired with)\b/i);
      expect(
        wordCount,
        `${project.slug} oneLineSummary should stay under 28 words for card scannability`,
      ).toBeLessThanOrEqual(28);
      expect(
        hyphenatedWords.length,
        `${project.slug} oneLineSummary packs too many hyphenated modifiers (${hyphenatedWords.join(", ")})`,
      ).toBeLessThanOrEqual(2);
    }
  });

  it("keeps figure captions focused on substance and story rather than image encoding specs", () => {
    const componentDir = path.join(ROOT, "src", "components");
    const tsxFiles = fs
      .readdirSync(componentDir)
      .filter((name) => name.endsWith(".tsx"))
      .map((name) => path.join("src", "components", name));

    const encodingSpecPatterns: readonly RegExp[] = [
      /\bPNG-?8\b/i,
      /\bPNG-?24\b/i,
      /\blossless indexed\b/i,
      /\b(?:WebP|JPEG|AVIF)\b/i,
      /\bbit[- ]depth\b/i,
    ];

    for (const file of tsxFiles) {
      const content = readText(file);
      const captions = [...content.matchAll(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/g)].map(
        (match) => match[1]!.replace(/\s+/g, " ").trim(),
      );
      for (const caption of captions) {
        for (const pattern of encodingSpecPatterns) {
          expect(
            caption,
            `${file} figcaption leaks raw asset encoding spec (${pattern}): ${caption}`,
          ).not.toMatch(pattern);
        }
      }
    }
  });
});
