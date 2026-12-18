/**
 * Build-time generator emitting deterministic static syndication and discovery files:
 * public/feed.xml, public/feed.json, public/llms.txt, public/llms-full.txt, public/sitemap.xml.
 */

import fs from "node:fs/promises";
import path from "node:path";
import {
  buildJsonFeed,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRssXml,
  buildSitemapXml,
} from "../src/lib/feeds.ts";
import { ALL_PROJECTS } from "../src/lib/projects.ts";
import { SITE_URL } from "../src/lib/site.ts";
import { getAllEntries } from "../src/lib/writing.ts";

const PUBLIC_DIR = path.join(process.cwd(), "public");

async function main(): Promise<void> {
  const entries = await getAllEntries();
  await fs.mkdir(PUBLIC_DIR, { recursive: true });

  const outputs: Array<{ filename: string; content: string }> = [
    { filename: "feed.xml", content: buildRssXml(SITE_URL, entries) },
    { filename: "feed.json", content: buildJsonFeed(SITE_URL, entries) },
    { filename: "llms.txt", content: buildLlmsTxt(SITE_URL, ALL_PROJECTS, entries) },
    { filename: "llms-full.txt", content: buildLlmsFullTxt(SITE_URL, ALL_PROJECTS, entries) },
    { filename: "sitemap.xml", content: buildSitemapXml(SITE_URL, ALL_PROJECTS, entries) },
  ];

  await Promise.all(
    outputs.map(async ({ filename, content }) => {
      await fs.writeFile(path.join(PUBLIC_DIR, filename), content, "utf8");
    }),
  );

  console.log(
    `Generated ${outputs.length} static discovery artifacts for ${ALL_PROJECTS.length} projects and ${entries.length} writing entries.`,
  );
}

main().catch((error: unknown) => {
  console.error("Failed to generate static artifacts:", error);
  process.exit(1);
});
