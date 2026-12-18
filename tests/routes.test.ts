import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_PROJECTS } from "@/lib/projects";
import { getAllEntries } from "@/lib/writing";

const KEBAB_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STALE_SHORT_ROUTE_PATTERN =
  /(?:href=["']|\]\()\/(?:explore|apps\/(?:fleet|classifier|patch-eval)|fleet|classifier|patch-eval)(?:\/|["')?#])/g;

function walkFiles(dir: string, extensions: Set<string>): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, extensions));
    } else if (extensions.has(path.extname(entry.name))) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("URL routing and canonical naming conventions", () => {
  it("uses strict lowercase kebab-case slugs for every project and writing entry", async () => {
    for (const project of ALL_PROJECTS) {
      expect(project.slug).toMatch(KEBAB_SLUG_PATTERN);
    }
    const entries = await getAllEntries();
    for (const entry of entries) {
      expect(entry.slug).toMatch(KEBAB_SLUG_PATTERN);
    }
  });

  it("aligns every liveAppPath with its canonical /apps/<project-slug>/ route", () => {
    const appsRoot = path.join(process.cwd(), "src", "app", "apps");
    expect(fs.existsSync(path.join(appsRoot, "page.tsx"))).toBe(true);
    expect(fs.existsSync(path.join(appsRoot, "[slug]", "page.tsx"))).toBe(true);
    expect(fs.existsSync(path.join(process.cwd(), "src", "app", "explore"))).toBe(false);

    for (const legacyDir of ["fleet", "classifier", "patch-eval", "tagmeme"]) {
      expect(
        fs.existsSync(path.join(appsRoot, legacyDir)),
        `Legacy shorthand route directory still exists: src/app/apps/${legacyDir}`,
      ).toBe(false);
    }

    for (const project of ALL_PROJECTS) {
      if (project.liveAppPath) {
        expect(project.liveAppPath).toBe(`/apps/${project.slug}/`);
      }
    }
  });

  it("leaves zero stale shorthand route links (/fleet, /apps/fleet, /apps/classifier, /apps/patch-eval) in src or content", () => {
    const files = [
      ...walkFiles(path.join(process.cwd(), "src"), new Set([".ts", ".tsx"])),
      ...walkFiles(path.join(process.cwd(), "content"), new Set([".md"])),
    ];

    for (const filePath of files) {
      const content = fs.readFileSync(filePath, "utf-8");
      const matches = content.match(STALE_SHORT_ROUTE_PATTERN);
      expect(matches, `Stale shorthand route in ${filePath}: ${matches?.join(", ")}`).toBeNull();
    }
  });

  it("ships /privacy/ and /terms/ pages linked from SiteFooter without crowding SiteHeader", () => {
    const privacyPath = path.join(process.cwd(), "src", "app", "privacy", "page.tsx");
    const termsPath = path.join(process.cwd(), "src", "app", "terms", "page.tsx");
    expect(fs.existsSync(privacyPath)).toBe(true);
    expect(fs.existsSync(termsPath)).toBe(true);

    const privacy = fs.readFileSync(privacyPath, "utf-8");
    const terms = fs.readFileSync(termsPath, "utf-8");
    const footer = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "SiteFooter.tsx"),
      "utf-8",
    );
    const header = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "SiteHeader.tsx"),
      "utf-8",
    );

    expect(privacy).toContain("krutledge-theme");
    expect(privacy).toContain("Cloudflare");
    expect(privacy).toContain("/apps/tagmeme/");
    expect(terms).toContain("LICENSE");
    expect(terms).toContain("© 2026 Kevin Rutledge");

    expect(footer).toContain('href="/privacy/"');
    expect(footer).toContain('href="/terms/"');
    expect(header).not.toContain("/privacy/");
    expect(header).not.toContain("/terms/");
  });
});
