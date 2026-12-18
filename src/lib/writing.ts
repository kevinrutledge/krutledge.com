/**
 * Build-time Markdown loader with strict Zod frontmatter validation,
 * GitHub Flavored Markdown tables, and server-rendered KaTeX equations.
 */

import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import rehypeKatex from "rehype-katex";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import {
  ArticleDiagramIdSchema,
  InteractiveWidgetKindSchema,
  WritingFrontmatterSchema,
  type ArticleDiagramId,
  type InteractiveWidgetKind,
  type WritingEntry,
} from "../contracts/showcase.ts";

const CONTENT_ROOT = path.join(process.cwd(), "content");

export type ArticleBlock =
  | { type: "html"; html: string }
  | { type: "diagram"; id: ArticleDiagramId }
  | { type: "widget"; widget: InteractiveWidgetKind }
  | { type: "derivation"; summary: string; html: string };

const HTML_MARKER_PATTERN =
  /<p>:::(diagram|widget)\[([a-z0-9-]+)\]<\/p>|<p>:::derivation-start\[([^\]]+)\]<\/p>([\s\S]*?)<p>:::derivation-end<\/p>/g;
const MARKDOWN_MARKER_LINE_PATTERN = /^\s*:::(?:diagram|widget)\[[a-z0-9-]+\]\s*$/gm;
const MARKDOWN_DERIVATION_FENCE_PATTERN = /^\s*:::derivation\[([^\]]+)\]\s*$|^\s*:::\s*$/gm;

function preprocessDerivationBlocks(markdown: string): string {
  return markdown.replace(
    /^:::derivation\[([^\]]+)\]\s*\n([\s\S]*?)^:::\s*$/gm,
    (_match, summary: string, body: string) => {
      const encoded = encodeURIComponent(summary.trim());
      return `\n\n:::derivation-start[${encoded}]\n\n${body.trim()}\n\n:::derivation-end\n\n`;
    },
  );
}

/**
 * Split rendered article HTML around standalone :::diagram[id] and :::widget[kind] markers
 * so articles interleave theme-safe SVGs and interactive probes at the exact argument point.
 */
export function splitArticleBlocks(html: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  let cursor = 0;

  for (const match of html.matchAll(HTML_MARKER_PATTERN)) {
    const start = match.index ?? 0;
    const before = html.slice(cursor, start).trim();
    if (before.length > 0) {
      blocks.push({ type: "html", html: before });
    }

    const kind = match[1];
    const rawTarget = match[2];
    const encodedSummary = match[3];
    const derivationHtml = match[4];
    if (kind === "diagram" && rawTarget) {
      blocks.push({ type: "diagram", id: ArticleDiagramIdSchema.parse(rawTarget) });
    } else if (kind === "widget" && rawTarget) {
      blocks.push({ type: "widget", widget: InteractiveWidgetKindSchema.parse(rawTarget) });
    } else if (encodedSummary !== undefined && derivationHtml !== undefined) {
      blocks.push({
        type: "derivation",
        summary: decodeURIComponent(encodedSummary),
        html: derivationHtml.trim(),
      });
    }

    cursor = start + match[0].length;
  }

  const tail = html.slice(cursor).trim();
  if (tail.length > 0) {
    blocks.push({ type: "html", html: tail });
  }

  return blocks;
}

/**
 * Remove inline figure marker lines from raw Markdown before exporting RSS, JSON Feed, or llms-full.txt.
 */
export function stripArticleMarkers(markdown: string): string {
  return markdown
    .replace(MARKDOWN_MARKER_LINE_PATTERN, "")
    .replace(MARKDOWN_DERIVATION_FENCE_PATTERN, (_m, title?: string) => (title ? `**${title}**` : ""))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Convert Markdown with GFM tables and LaTeX math ($...$ / $$...$$) into static HTML.
 */
export async function renderMarkdownToHtml(markdown: string): Promise<string> {
  const prepared = preprocessDerivationBlocks(markdown);
  const result = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype)
    .use(rehypeKatex)
    .use(rehypeStringify)
    .process(prepared);

  return String(result);
}

/**
 * Parse a single Markdown file, validating frontmatter through WritingFrontmatterSchema.
 */
export async function parseMarkdownDocument(
  slug: string,
  rawContent: string,
): Promise<WritingEntry> {
  const { data, content } = matter(rawContent);
  const frontmatter = WritingFrontmatterSchema.parse(data);
  const markdownBody = content.trim();
  const htmlBody = await renderMarkdownToHtml(markdownBody);

  return {
    ...frontmatter,
    slug,
    markdownBody,
    htmlBody,
  };
}

async function loadSectionEntries(
  section: "writing" | "notes",
  baseDir: string = CONTENT_ROOT,
): Promise<WritingEntry[]> {
  const sectionDir = path.join(baseDir, section);
  let filenames: string[];

  try {
    filenames = await fs.readdir(sectionDir);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") {
      return [];
    }
    throw error;
  }

  const markdownFiles = filenames.filter((name) => name.endsWith(".md")).sort();
  const entries = await Promise.all(
    markdownFiles.map(async (filename) => {
      const slug = filename.replace(/\.md$/, "");
      const fullPath = path.join(sectionDir, filename);
      const raw = await fs.readFile(fullPath, "utf8");
      const entry = await parseMarkdownDocument(slug, raw);
      if (entry.kind !== section) {
        throw new Error(
          `Content file ${section}/${filename} declares kind "${entry.kind}" instead of "${section}".`,
        );
      }
      return entry;
    }),
  );

  entries.sort((left, right) => right.publishedAt.localeCompare(left.publishedAt));
  return entries;
}

/**
 * Load all long-form technical articles from content/writing/.
 */
export async function getWritingPosts(baseDir?: string): Promise<WritingEntry[]> {
  return loadSectionEntries("writing", baseDir);
}

/**
 * Load all concise engineering field notes from content/notes/.
 */
export async function getEngineeringNotes(baseDir?: string): Promise<WritingEntry[]> {
  return loadSectionEntries("notes", baseDir);
}

/**
 * Load and merge both writing posts and engineering notes sorted newest first.
 */
export async function getAllEntries(baseDir?: string): Promise<WritingEntry[]> {
  const [writing, notes] = await Promise.all([
    getWritingPosts(baseDir),
    getEngineeringNotes(baseDir),
  ]);
  return [...writing, ...notes].sort((left, right) =>
    right.publishedAt.localeCompare(left.publishedAt),
  );
}

/**
 * Retrieve a single entry by section and slug.
 */
export async function getEntryBySlug(
  section: "writing" | "notes",
  slug: string,
  baseDir?: string,
): Promise<WritingEntry | undefined> {
  const entries = await loadSectionEntries(section, baseDir);
  return entries.find((entry) => entry.slug === slug);
}
