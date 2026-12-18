/**
 * Deterministic generators for RSS 2.0 (/feed.xml), JSON Feed 1.1 (/feed.json),
 * AI-readable site indexes (/llms.txt, /llms-full.txt), and /sitemap.xml.
 */

import type { ProjectCaseStudy, ProjectItem, WritingEntry } from "../contracts/showcase.ts";
import {
  SITE_FEED_DESCRIPTION,
  SITE_FEED_TITLE,
  SITE_LLMS_BIO,
  SITE_NAME,
} from "./site.ts";
import { stripArticleMarkers } from "./writing.ts";

type FeedProject = ProjectItem & {
  takeHome?: Pick<ProjectCaseStudy["takeHome"], "repoAccess" | "privateNotePath">;
};

function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

function resolveSiteLinks(siteUrl: string, markdown: string): string {
  const base = trimTrailingSlash(siteUrl);
  return stripArticleMarkers(markdown).replace(/\]\(\/(?!\/)/g, `](${base}/`);
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function postUrl(siteUrl: string, post: WritingEntry): string {
  const base = trimTrailingSlash(siteUrl);
  const section = post.kind === "notes" ? "notes" : "writing";
  return `${base}/${section}/${post.slug}/`;
}

/**
 * Build a standards-compliant RSS 2.0 XML document for writing and engineering notes.
 */
export function buildRssXml(siteUrl: string, posts: readonly WritingEntry[]): string {
  const base = trimTrailingSlash(siteUrl);
  const itemsXml = posts
    .map((post) => {
      const link = postUrl(base, post);
      const pubDate = new Date(`${post.publishedAt}T12:00:00Z`).toUTCString();
      return [
        "    <item>",
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <category>${escapeXml(post.category)}</category>`,
        `      <description>${escapeXml(post.takeaway)}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(SITE_FEED_TITLE)}</title>`,
    `    <link>${escapeXml(base)}/</link>`,
    `    <atom:link href="${escapeXml(base)}/feed.xml" rel="self" type="application/rss+xml" />`,
    `    <description>${escapeXml(SITE_FEED_DESCRIPTION)}</description>`,
    "    <language>en-us</language>",
    itemsXml,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

/**
 * Build a JSON Feed 1.1 payload for programmatic feed readers and tools.
 */
export function buildJsonFeed(siteUrl: string, posts: readonly WritingEntry[]): string {
  const base = trimTrailingSlash(siteUrl);
  const payload = {
    version: "https://jsonfeed.org/version/1.1",
    title: SITE_FEED_TITLE,
    home_page_url: `${base}/`,
    feed_url: `${base}/feed.json`,
    description: SITE_FEED_DESCRIPTION,
    authors: [{ name: SITE_NAME, url: `${base}/` }],
    items: posts.map((post) => {
      const url = postUrl(base, post);
      return {
        id: url,
        url,
        title: post.title,
        summary: post.takeaway,
        content_text: resolveSiteLinks(base, post.markdownBody),
        date_published: `${post.publishedAt}T12:00:00Z`,
        tags: [post.kind, post.category],
      };
    }),
  };

  return `${JSON.stringify(payload, null, 2)}\n`;
}

/**
 * Build a concise Markdown index at /llms.txt for AI sourcers and developer tools.
 */
export function buildLlmsTxt(
  siteUrl: string,
  projects: readonly FeedProject[],
  posts: readonly WritingEntry[],
): string {
  const base = trimTrailingSlash(siteUrl);
  const projectLines = projects.map((project) => {
    const isPrivateCoursework = project.takeHome?.repoAccess === "private-coursework";
    const privateNotePath = project.takeHome?.privateNotePath;
    const refPart =
      isPrivateCoursework && privateNotePath
        ? `Note: ${base}${privateNotePath.startsWith("/") ? privateNotePath : `/${privateNotePath}`}`
        : `Code: ${project.githubUrl}`;
    const appPart = project.liveAppPath
      ? ` App: ${base}${project.liveAppPath.startsWith("/") ? project.liveAppPath : `/${project.liveAppPath}`}`
      : project.externalLiveUrl
        ? ` App: ${project.externalLiveUrl}`
        : "";
    return `- [${project.title}](${base}/projects/${project.slug}/) (${project.headlineMetric}): ${project.oneLineSummary} ${refPart}${appPart}`;
  });
  const postLines = posts.map(
    (post) => `- [${post.title}](${postUrl(base, post)}): ${post.takeaway}`,
  );

  return [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_LLMS_BIO}`,
    "",
    "## Core Routes",
    `- [Home](${base}/)`,
    `- [Projects & Case Studies](${base}/projects/)`,
    `- [Interactive Browser Apps](${base}/apps/)`,
    `- [Writing & Engineering Notes](${base}/writing/)`,
    `- [Field Notes](${base}/notes/)`,
    `- [RSS Feed](${base}/feed.xml)`,
    `- [JSON Feed](${base}/feed.json)`,
    "",
    "## Featured Systems & Projects",
    ...projectLines,
    "",
    "## Recent Writing",
    ...postLines,
    "",
  ].join("\n");
}

/**
 * Build an expanded single-file Markdown summary at /llms-full.txt.
 */
export function buildLlmsFullTxt(
  siteUrl: string,
  projects: readonly FeedProject[],
  posts: readonly WritingEntry[],
): string {
  const header = buildLlmsTxt(siteUrl, projects, posts);
  const expandedPosts = posts.map(
    (post) =>
      [
        `## ${post.title}`,
        `URL: ${postUrl(siteUrl, post)}`,
        `Takeaway: ${post.takeaway}`,
        "",
        resolveSiteLinks(siteUrl, post.markdownBody.trim()),
      ].join("\n"),
  );

  return `${header}\n---\n\n${expandedPosts.join("\n\n---\n\n")}\n`;
}

/**
 * Build /sitemap.xml enumerating static routes, projects, interactive apps, and posts.
 */
export function buildSitemapXml(
  siteUrl: string,
  projects: readonly ProjectItem[],
  posts: readonly WritingEntry[],
): string {
  const base = trimTrailingSlash(siteUrl);
  const urls = new Set<string>([
    `${base}/`,
    `${base}/projects/`,
    `${base}/apps/`,
    `${base}/writing/`,
    `${base}/notes/`,
    `${base}/privacy/`,
    `${base}/terms/`,
  ]);

  for (const project of projects) {
    urls.add(`${base}/projects/${project.slug}/`);
    if (project.liveAppPath) {
      const normalizedPath = project.liveAppPath.startsWith("/")
        ? project.liveAppPath
        : `/${project.liveAppPath}`;
      urls.add(`${base}${normalizedPath}`);
    }
  }

  for (const post of posts) {
    urls.add(postUrl(base, post));
  }

  const entries = [...urls]
    .sort()
    .map((loc) => `  <url><loc>${escapeXml(loc)}</loc></url>`)
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    entries,
    "</urlset>",
    "",
  ].join("\n");
}
