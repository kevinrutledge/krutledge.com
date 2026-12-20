import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";
import { ALL_PROJECTS } from "@/lib/projects";
import { getAllEntries } from "@/lib/writing";

const OUT_DIR = path.join(process.cwd(), "out");
const PUBLIC_DIR = path.join(process.cwd(), "public");

function walkFiles(dir: string, predicate: (filePath: string) => boolean): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, predicate));
    } else if (predicate(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

function routePathToOutHtml(routePath: string): string {
  const trimmed = routePath.replace(/^\/+/, "").replace(/\/+$/, "");
  return trimmed ? path.join(OUT_DIR, trimmed, "index.html") : path.join(OUT_DIR, "index.html");
}

function outHtmlToRoutePath(filePath: string): string {
  const rel = path.relative(OUT_DIR, filePath).replace(/\\/g, "/");
  if (rel === "index.html") {
    return "/";
  }
  if (rel.endsWith("/index.html")) {
    return `/${rel.slice(0, -"index.html".length)}`;
  }
  return `/${rel}`;
}

describe("static export build integrity (out/)", () => {
  it("keeps out/sitemap.xml in exact bijection with exported HTML routes", () => {
    expect(fs.existsSync(OUT_DIR), "Run `npm run build` before `npm run test:build`").toBe(true);

    const sitemap = fs.readFileSync(path.join(OUT_DIR, "sitemap.xml"), "utf8");
    const sitemapRoutes = [...sitemap.matchAll(/<loc>https:\/\/krutledge\.com(\/[^<]*)<\/loc>/g)]
      .map((match) => match[1]!)
      .sort();

    expect(sitemapRoutes.length).toBeGreaterThanOrEqual(20);
    expect(new Set(sitemapRoutes).size).toBe(sitemapRoutes.length);

    for (const route of sitemapRoutes) {
      const htmlPath = routePathToOutHtml(route);
      expect(fs.existsSync(htmlPath), `Missing exported HTML for sitemap route ${route}`).toBe(true);
      const html = fs.readFileSync(htmlPath, "utf8");
      expect(html).toContain("<!DOCTYPE html>");
      expect(html).toContain("<title>");
      expect(html).toContain("<main");
    }

    const exportedRoutes = walkFiles(OUT_DIR, (f) => f.endsWith(".html"))
      .map(outHtmlToRoutePath)
      .filter((route) => route !== "/404.html" && route !== "/404/" && !route.startsWith("/_not-found"))
      .sort();

    expect(exportedRoutes).toEqual(sitemapRoutes);
  });

  it("contains zero broken internal links, stale /explore/ URLs, localhost URLs, or KaTeX parse errors", () => {
    const htmlFiles = walkFiles(OUT_DIR, (f) => f.endsWith(".html"));
    expect(htmlFiles.length).toBeGreaterThanOrEqual(21);

    const redirects = fs.readFileSync(path.join(PUBLIC_DIR, "_redirects"), "utf8");
    const redirectSources = new Set(
      redirects
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("#"))
        .map((line) => line.split(/\s+/)[0]!),
    );

    const broken: string[] = [];
    const swallowedProseInTex = /\b[a-z]{3,}\s+[a-z]{3,}\s+[a-z]{3,}\b/;
    const rawLatexOutsideKatex = /\\(?:theta|mathrm|lVert|rVert|cdot|lambda|sum|frac|sigma|Delta)\b/;

    for (const htmlFile of htmlFiles) {
      const html = fs.readFileSync(htmlFile, "utf8");
      expect(html, `KaTeX error span in ${htmlFile}`).not.toContain("katex-error");
      expect(html, `Localhost leak in ${htmlFile}`).not.toContain("http://localhost");
      expect(html, `Stale /explore/ link in ${htmlFile}`).not.toContain('href="/explore/');

      for (const texMatch of html.matchAll(
        /<annotation encoding="application\/x-tex">([\s\S]*?)<\/annotation>/g,
      )) {
        const texWithoutTextMacros = texMatch[1]!.replace(/\\text\{[^}]*\}/g, "");
        expect(
          texWithoutTextMacros,
          `Swallowed English prose inside KaTeX math in ${htmlFile}: ${texMatch[1]}`,
        ).not.toMatch(swallowedProseInTex);
      }

      const mainMatch = html.match(/<main[\s\S]*?<\/main>/);
      if (mainMatch) {
        let visibleMain = "";
        let cursor = 0;
        const mainHtml = mainMatch[0];
        while (cursor < mainHtml.length) {
          const katexStart = mainHtml.indexOf('<span class="katex', cursor);
          if (katexStart === -1) {
            visibleMain += mainHtml.slice(cursor);
            break;
          }
          visibleMain += mainHtml.slice(cursor, katexStart);
          let depth = 0;
          let pos = katexStart;
          while (pos < mainHtml.length) {
            const nextOpen = mainHtml.indexOf("<span", pos);
            const nextClose = mainHtml.indexOf("</span>", pos);
            if (nextClose === -1) {
              pos = mainHtml.length;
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
        const withoutCode = visibleMain.replace(/<code[\s\S]*?<\/code>/g, "");
        expect(
          withoutCode,
          `Leaked raw LaTeX outside KaTeX in ${htmlFile}`,
        ).not.toMatch(rawLatexOutsideKatex);
      }

      for (const match of html.matchAll(/href="(\/[^"#?]*)"/g)) {
        const href = match[1]!;
        if (redirectSources.has(href)) {
          continue;
        }
        const directTarget = path.join(OUT_DIR, href);
        const indexTarget = routePathToOutHtml(href);
        const exists =
          (fs.existsSync(directTarget) && fs.statSync(directTarget).isFile()) ||
          fs.existsSync(indexTarget) ||
          fs.existsSync(`${directTarget}.html`);
        if (!exists) {
          broken.push(`${path.relative(OUT_DIR, htmlFile)} -> ${href}`);
        }
      }
    }

    expect(broken).toEqual([]);
  });

  it("isolates built KaTeX CSS strictly to article and case-study detail routes", () => {
    const cssDir = path.join(OUT_DIR, "_next", "static", "css");
    const katexChunks = fs
      .readdirSync(cssDir)
      .filter((name) => name.endsWith(".css"))
      .filter((name) => fs.readFileSync(path.join(cssDir, name), "utf8").includes("KaTeX_Main"));

    expect(katexChunks.length).toBeGreaterThanOrEqual(1);

    const htmlFiles = walkFiles(OUT_DIR, (f) => f.endsWith(".html"));
    for (const htmlFile of htmlFiles) {
      const route = outHtmlToRoutePath(htmlFile);
      const html = fs.readFileSync(htmlFile, "utf8");
      const loadsKatex = katexChunks.some((chunk) => html.includes(chunk));
      const expectsKatex =
        (route.startsWith("/writing/") && route !== "/writing/") ||
        (route.startsWith("/notes/") && route !== "/notes/") ||
        (route.startsWith("/projects/") && route !== "/projects/");

      expect(loadsKatex, `Unexpected KaTeX CSS state on ${route}`).toBe(expectsKatex);
    }
  });

  it("wires valid icons, manifest, feeds, redirect targets, and per-route titles in built output", async () => {
    const homeHtml = fs.readFileSync(path.join(OUT_DIR, "index.html"), "utf8");
    const privacyHtml = fs.readFileSync(routePathToOutHtml("/privacy/"), "utf8");
    const termsHtml = fs.readFileSync(routePathToOutHtml("/terms/"), "utf8");
    expect(homeHtml).toContain(`href="${CONTACT_MAILTO}"`);
    expect(homeHtml).toContain('application/ld+json');
    expect(homeHtml).toContain('"@type":"Person"');
    expect(homeHtml).toContain('"url":"https://krutledge.com"');
    expect(privacyHtml).toContain(`href="${CONTACT_MAILTO}"`);
    expect(privacyHtml).toContain(CONTACT_EMAIL);
    expect(termsHtml).toContain(`href="${CONTACT_MAILTO}"`);
    expect(termsHtml).toContain(CONTACT_EMAIL);
    for (const asset of [
      "/icon.svg",
      "/favicon.ico",
      "/apple-icon.png",
      "/manifest.webmanifest",
      "/feed.xml",
      "/feed.json",
    ]) {
      const hasRelative = homeHtml.includes(`href="${asset}"`);
      const hasCanonical = homeHtml.includes(`href="https://krutledge.com${asset}"`);
      expect(hasRelative || hasCanonical, `Missing link to ${asset} in out/index.html`).toBe(true);
      expect(fs.existsSync(path.join(OUT_DIR, asset)), `Missing exported asset ${asset}`).toBe(true);
    }

    const svgPos = homeHtml.indexOf('href="/icon.svg"');
    const icoPos = homeHtml.indexOf('href="/favicon.ico"');
    expect(svgPos).toBeGreaterThan(-1);
    expect(svgPos).toBeLessThan(icoPos);

    for (const project of ALL_PROJECTS) {
      const caseHtml = fs.readFileSync(routePathToOutHtml(`/projects/${project.slug}/`), "utf8");
      expect(caseHtml).toContain(`<title>${project.title.replace(/&/g, "&amp;")} | Kevin Rutledge</title>`);
      if (project.liveAppPath) {
        const appHtml = fs.readFileSync(routePathToOutHtml(project.liveAppPath), "utf8");
        expect(appHtml).toContain("Interactive Explorer | Kevin Rutledge</title>");
        const titleMatch = appHtml.match(/<title>([^<]+)<\/title>/);
        expect(titleMatch?.[1]).toBeTruthy();
        expect((titleMatch![1]!.match(/:/g) ?? []).length).toBeLessThanOrEqual(1);
      }
    }

    const entries = await getAllEntries();
    for (const entry of entries) {
      const route = `/${entry.kind === "notes" ? "notes" : "writing"}/${entry.slug}/`;
      const entryHtml = fs.readFileSync(routePathToOutHtml(route), "utf8");
      expect(entryHtml).toContain(`<title>${entry.title.replace(/&/g, "&amp;")} | Kevin Rutledge</title>`);
    }

    const redirects = fs.readFileSync(path.join(PUBLIC_DIR, "_redirects"), "utf8");
    for (const line of redirects.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }
      const [, dest] = trimmed.split(/\s+/);
      expect(dest).toBeTruthy();
      expect(
        fs.existsSync(routePathToOutHtml(dest!)),
        `Redirect target ${dest} missing from out/`,
      ).toBe(true);
    }
  });
});
