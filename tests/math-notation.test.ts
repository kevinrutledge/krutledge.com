import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { renderInlineMathText } from "../src/lib/math.ts";
import { ALL_PROJECTS } from "../src/lib/projects.ts";
import { renderMarkdownToHtml, splitArticleBlocks } from "../src/lib/writing.ts";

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

describe("math typography, derivations, and article widget layout", () => {
  it("preserves currency amounts like $1.40 and $5.00 while rendering inline LaTeX", () => {
    const html = renderInlineMathText(
      "Verified with a $1.40 spot test under a $5.00 cap and $\\Delta = +0.87$.",
    );
    expect(html).toContain("$1.40");
    expect(html).toContain("$5.00");
    expect(html).toContain("katex");
  });

  it("parses :::derivation[Title] blocks in Markdown into structured collapsible blocks with KaTeX", async () => {
    const md = [
      "Intro paragraph.",
      "",
      ":::derivation[Derivation: Unit Axis Projection]",
      "Normalize the centroid difference:",
      "",
      "$$",
      "u = \\frac{v}{\\|v\\|_2}",
      "$$",
      ":::",
      "",
      "Closing paragraph.",
    ].join("\n");

    const html = await renderMarkdownToHtml(md);
    const blocks = splitArticleBlocks(html);
    const derivation = blocks.find((b) => b.type === "derivation");
    expect(derivation).toBeDefined();
    if (derivation?.type === "derivation") {
      expect(derivation.summary).toBe("Derivation: Unit Axis Projection");
      expect(derivation.html).toContain("katex-display");
    }
  });

  it("uses dedicated mode='article' for writing embeds and auto-sizes tagmeme textareas", () => {
    const articleBody = readText("src/components/ArticleBody.tsx");
    const tagmeme = readText("src/components/TagmemeAnalyzer.tsx");
    expect(articleBody).toContain('mode="article"');
    expect(tagmeme).toContain('mode?: "full" | "deck" | "article"');
    expect(tagmeme).toContain("scrollHeight");
    expect(tagmeme).toContain("resize-none");
  });

  it("keeps multi-token equations in display blocks rather than wrapping long inline math in essays", () => {
    const markdownFiles = collectMarkdownFiles(path.join(ROOT, "content"));
    for (const file of markdownFiles) {
      const stripped = readText(file)
        .replace(/```[\s\S]*?```/g, "")
        .replace(/\$\$[\s\S]*?\$\$/g, "");
      const inlineMatches = stripped.match(/(?<!\$)\$(?!\$)([^$\n]+)\$(?!\$)/g) ?? [];
      for (const match of inlineMatches) {
        expect(
          match.length,
          `${file} has an overly long inline formula that should be a display block: ${match}`,
        ).toBeLessThanOrEqual(40);
      }
    }
  });

  it("gives every mathematical case study a finalized keyFormula with a symbol legend", () => {
    const mathSlugs = [
      "job-posting-classifier",
      "drive-fleet-reliability",
      "tagmeme",
      "agent-patch-features",
      "ffxiv-chocobo-racing-calculator",
      "distributed-systems-ml-scaling",
    ];
    for (const slug of mathSlugs) {
      const project = ALL_PROJECTS.find((p) => p.slug === slug);
      expect(project?.keyFormula, `${slug} should define keyFormula`).toBeDefined();
      expect(
        project?.keyFormula?.symbols?.length ?? 0,
        `${slug} keyFormula should include a symbol legend`,
      ).toBeGreaterThan(0);
    }
  });

  it("contains zero raw ASCII inequalities, scientific e-notation, or 'us' microseconds in visible UI copy", () => {
    const targets = [
      "src/lib/projects.ts",
      "src/components/ChocoboPanel.tsx",
      "src/components/SystemsScalingPanel.tsx",
      "src/components/ArticleDiagrams.tsx",
      "public/data/classifier.json",
    ];

    const forbidden: readonly RegExp[] = [
      /\ba\s*<=\s*8r/,
      /\bLock\s*&gt;=\s*R/,
      /\bsurf drop\s*&gt;=/,
      /\b1e-6\b/,
      /\b2\.34e-5\b/,
      /\b2\.4e-6\b/,
      /\b10\^6\b/,
      /\+1\.2 us\b/,
    ];

    for (const file of targets) {
      const content = readText(file);
      for (const pattern of forbidden) {
        expect(content, `${file} matched raw ASCII math pattern ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("stacks multi-equation display blocks vertically instead of joining them with commas", () => {
    const commaJoinPattern = /,\s*\\q?quad\b/;

    for (const project of ALL_PROJECTS) {
      if (!project.keyFormula) continue;
      expect(
        project.keyFormula.latex,
        `${project.slug} keyFormula joins multiple equations on one line with a comma`,
      ).not.toMatch(commaJoinPattern);
    }

    const markdownFiles = collectMarkdownFiles(path.join(ROOT, "content"));
    for (const file of markdownFiles) {
      const displayBlocks = readText(file).match(/\$\$[\s\S]*?\$\$/g) ?? [];
      for (const block of displayBlocks) {
        expect(
          block,
          `${file} display block joins multiple equations on one line with a comma: ${block}`,
        ).not.toMatch(commaJoinPattern);
      }
    }
  });
});
