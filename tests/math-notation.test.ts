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

function stripKatexSpans(html: string): string {
  let result = "";
  let cursor = 0;

  while (cursor < html.length) {
    const start = html.indexOf('<span class="katex', cursor);
    if (start === -1) {
      result += html.slice(cursor);
      break;
    }
    result += html.slice(cursor, start);

    let depth = 0;
    let pos = start;
    while (pos < html.length) {
      const nextOpen = html.indexOf("<span", pos);
      const nextClose = html.indexOf("</span>", pos);
      if (nextClose === -1) {
        pos = html.length;
        break;
      }
      if (nextOpen !== -1 && nextOpen < nextClose) {
        depth += 1;
        pos = nextOpen + 5;
      } else {
        depth -= 1;
        pos = nextClose + 7;
        if (depth === 0) {
          break;
        }
      }
    }
    cursor = pos;
  }

  return result;
}

describe("math typography, derivations, and article widget layout", () => {
  it("preserves currency amounts like $1.40 and $5.00 while rendering inline LaTeX", () => {
    const html = renderInlineMathText(
      "Verified with a $1.40 spot test under a $5.00 cap ($0/mo, $10k, $1,200.) and $\\Delta = +0.87$.",
    );
    expect(html).toContain("$1.40");
    expect(html).toContain("$5.00");
    expect(html).toContain("$0/mo");
    expect(html).toContain("$10k");
    expect(html).toContain("$1,200.");
    expect(html).toContain("katex");
  });

  it("renders inline LaTeX starting with decimals without backtracking into currency or swallowing English prose", () => {
    const input =
      "Adding L2-Init ($\\lambda \\lVert \\theta - \\theta_0 \\rVert_2^2$), Shrink and Perturb ($0.80\\,\\theta + 0.20\\,\\theta_{\\text{fresh}}$) with AdamW moment resets on drift alarms, and differentiable $100 \\cdot \\mathrm{softmax}(z)$ ascent ($0.5\\sigma$, $2.34 \\times 10^{-5}$) under a $1.40 spot cap ($0/mo).";
    const html = renderInlineMathText(input);

    // Currency stays literal while every inline formula renders in KaTeX.
    expect(html).toContain("$1.40");
    expect(html).toContain("$0/mo");
    expect(html).not.toContain("katex-error");

    const annotations = [...html.matchAll(/<annotation encoding="application\/x-tex">([\s\S]*?)<\/annotation>/g)].map(
      (match) => match[1]!,
    );
    expect(annotations).toEqual([
      "\\lambda \\lVert \\theta - \\theta_0 \\rVert_2^2",
      "0.80\\,\\theta + 0.20\\,\\theta_{\\text{fresh}}",
      "100 \\cdot \\mathrm{softmax}(z)",
      "0.5\\sigma",
      "2.34 \\times 10^{-5}",
    ]);

    // English prose between formulas must remain outside KaTeX spans with zero raw LaTeX leaks.
    const outsideKatex = stripKatexSpans(html);
    expect(outsideKatex).toContain("with AdamW moment resets on drift alarms, and differentiable");
    expect(outsideKatex).not.toMatch(/\\(?:theta|mathrm|lVert|rVert|text|cdot|lambda|sigma|times)/);
    expect(outsideKatex).not.toMatch(/\$(?!1\.40|0\/mo)/);
  });

  it("renders every case study keyFormula symbol, attribution, derivation step, and technical detail without leaked LaTeX or swallowed prose", () => {
    const rawLatexOutsideKatex = /\\(?:theta|mathrm|lVert|rVert|text|cdot|lambda|sum|frac|sigma|Delta|le|ge|times)\b/;
    const swallowedProseInTex = /\b[a-z]{3,}\s+[a-z]{3,}\s+[a-z]{3,}\b/;

    for (const project of ALL_PROJECTS) {
      const fields: Array<{ label: string; text: string }> = [];
      if (project.keyFormula) {
        fields.push({ label: `${project.slug}.attribution`, text: project.keyFormula.attribution });
        for (const sym of project.keyFormula.symbols ?? []) {
          fields.push({ label: `${project.slug}.symbol`, text: sym });
        }
        for (const step of project.keyFormula.derivation?.steps ?? []) {
          fields.push({ label: `${project.slug}.derivation`, text: step });
        }
      }
      for (const item of project.technicalDetails?.items ?? []) {
        fields.push({ label: `${project.slug}.technicalDetail`, text: item });
      }

      for (const field of fields) {
        const html = renderInlineMathText(field.text);
        expect(html, `${field.label} produced a KaTeX error`).not.toContain("katex-error");

        const annotations = [
          ...html.matchAll(/<annotation encoding="application\/x-tex">([\s\S]*?)<\/annotation>/g),
        ].map((match) => match[1]!);

        for (const tex of annotations) {
          const texWithoutTextMacros = tex.replace(/\\text\{[^}]*\}/g, "");
          expect(
            texWithoutTextMacros,
            `${field.label} swallowed English prose inside math delimiters: ${tex}`,
          ).not.toMatch(swallowedProseInTex);
        }

        const outsideKatex = stripKatexSpans(html);
        expect(
          outsideKatex,
          `${field.label} leaked raw LaTeX outside KaTeX: ${outsideKatex}`,
        ).not.toMatch(rawLatexOutsideKatex);
        expect(
          outsideKatex,
          `${field.label} left an unmatched dollar math fragment outside KaTeX: ${outsideKatex}`,
        ).not.toMatch(/\$(?!\d+(?:,\d{3})*(?:\.\d+)?(?=[.,;:)\]/?!]|$|\/|[kKmMbB]\b|\s))/);
      }
    }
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
      "rey-and-finn-apothecary",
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
