import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");
}

describe("footer push-to-bottom layout and mobile viewport safeguards", () => {
  it("uses non-sticky flex column push-to-bottom shell with explicit viewport export", () => {
    const layout = readSource("src/app/layout.tsx");
    const footer = readSource("src/components/SiteFooter.tsx");

    expect(layout).toContain("export const viewport: Viewport");
    expect(layout).toContain('width: "device-width"');
    expect(layout).toContain("overflow-x-clip");
    expect(layout).toContain('id="site-shell"');
    expect(layout).toContain("min-h-dvh");
    expect(layout).toContain("flex-col");
    expect(layout).toMatch(/<main[^>]*w-full[^>]*flex-1/);

    expect(footer).toContain("mt-auto");
    expect(footer).not.toMatch(/\bfixed\b|\bsticky\b/);
  });

  it("protects markdown tables and wide horizontal ECharts from crushing narrow mobile viewports", () => {
    const css = readSource("src/app/globals.css");
    const canvas = readSource("src/components/EChartCanvas.tsx");

    expect(css).toMatch(/\.article-prose table\s*\{[\s\S]*overflow-x:\s*auto/);
    expect(canvas).toContain("minWidth");
    expect(canvas).toContain("overflow-x-auto");

    for (const file of [
      "src/components/ChocoboPanel.tsx",
      "src/components/PatchEvalExplorer.tsx",
      "src/components/ClassifierExplorer.tsx",
      "src/components/FleetExplorer.tsx",
      "src/components/TagmemeAnalyzer.tsx",
    ]) {
      expect(readSource(file), `${file} should pass minWidth to wide horizontal chart`).toContain(
        "minWidth={",
      );
    }
  });

  it("prevents iOS Safari auto-zoom on mobile textareas and uses h-dvh on the slide deck overlay", () => {
    const tagmeme = readSource("src/components/TagmemeAnalyzer.tsx");
    const overlay = readSource("src/components/SlideDeckOverlay.tsx");

    const textareas = tagmeme.match(/<(?:textarea|AutoSizeTextarea)[\s\S]*?\/>/g) ?? [];
    const callSites = textareas.filter((block) => block.startsWith("<AutoSizeTextarea"));
    expect(callSites.length).toBeGreaterThanOrEqual(2);
    for (const block of callSites) {
      expect(block).toContain("text-base");
    }

    expect(overlay).toContain("h-dvh");
    expect(overlay).toContain("onTouchStart");
    expect(overlay).toContain("onTouchEnd");
  });

  it("scopes KaTeX CSS to writing routes and binds Geist/Geist Mono into ECharts without stale font names", () => {
    const layout = readSource("src/app/layout.tsx");
    const writingSlug = readSource("src/app/writing/[slug]/page.tsx");
    const notesSlug = readSource("src/app/notes/[slug]/page.tsx");
    const projectSlug = readSource("src/app/projects/[slug]/page.tsx");
    const charts = readSource("src/lib/charts.ts");
    const canvas = readSource("src/components/EChartCanvas.tsx");

    expect(layout).not.toContain("katex/dist/katex.min.css");
    expect(writingSlug).toContain("katex/dist/katex.min.css");
    expect(notesSlug).toContain("katex/dist/katex.min.css");
    expect(projectSlug).toContain("katex/dist/katex.min.css");

    expect(charts).not.toContain("JetBrains Mono");
    expect(charts).toContain("Geist Mono");
    expect(canvas).toContain("document.fonts");
    expect(canvas).toContain("CHART_SANS_FONT");
  });

  it("enforces a 12px UI metadata floor, 65ch prose measure, wrapping deck tabs, and working slide-deck triggers", () => {
    const css = readSource("src/app/globals.css");
    expect(css).toContain("max-width: 65ch");

    function collectTsx(dir: string): string[] {
      const results: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          results.push(...collectTsx(full));
        } else if (entry.name.endsWith(".tsx")) {
          results.push(full);
        }
      }
      return results;
    }

    for (const file of collectTsx(path.join(process.cwd(), "src"))) {
      const text = fs.readFileSync(file, "utf8");
      const rel = path.relative(process.cwd(), file);
      expect(text, `${rel} must not use sub-12px text-[10px]`).not.toContain("text-[10px]");
      expect(text, `${rel} must not use sub-12px text-[11px]`).not.toContain("text-[11px]");
      expect(text, `${rel} must not faux-bold Geist Mono at 800`).not.toMatch(
        /font-mono[^"]*font-extrabold|font-extrabold[^"]*font-mono/,
      );
    }

    for (const file of [
      "src/components/FleetExplorer.tsx",
      "src/components/TagmemeAnalyzer.tsx",
      "src/components/ChocoboPanel.tsx",
    ]) {
      const text = readSource(file);
      expect(text, `${file} tab strip must wrap on narrow phones`).toContain("flex-wrap");
    }

    const projectSlug = readSource("src/app/projects/[slug]/page.tsx");
    const caseStudy = readSource("src/components/CaseStudyView.tsx");
    // Primary Slide Deck trigger must not rely on a stale client-nav <Link href="?present=1">
    // without reactive search-param handling or direct event/state triggering.
    if (projectSlug.includes('href="?present=1"')) {
      expect(caseStudy).toContain("useSearchParams");
    }
  });

  it("renders ThemeToggle as a single click-anywhere Sun/Moon switch with aria-pressed, OS-sync, and override reset", () => {
    const toggle = readSource("src/components/ThemeToggle.tsx");
    const layout = readSource("src/app/layout.tsx");

    expect(layout).toContain("prefers-color-scheme: dark");
    expect(toggle).not.toContain('role="group"');
    expect(toggle.match(/<button\b/g)?.length).toBe(1);
    expect(toggle).toContain('aria-label="Dark mode"');
    expect(toggle).toContain("aria-pressed=");
    expect(toggle.match(/<svg\b/g)?.length).toBe(2);
    expect(toggle).toContain('addEventListener("theme-change"');
    expect(toggle).toContain("prefers-color-scheme: dark");
    expect(toggle).toContain("removeItem(STORAGE_KEY)");
  });

  it("renders a two-tier SiteFooter with Core 3 outreach icons and quiet legal/RSS sub-bar", () => {
    const footer = readSource("src/components/SiteFooter.tsx");
    const privacy = readSource("src/app/privacy/page.tsx");
    const terms = readSource("src/app/terms/page.tsx");
    const home = readSource("src/app/page.tsx");

    expect(footer).toContain("https://github.com/kevinrutledge");
    expect(footer).toContain("https://www.linkedin.com/in/kevin-s-rutledge");
    expect(footer).toContain("CONTACT_MAILTO");
    expect(footer).not.toContain("@gmail.com");
    expect(privacy).toContain("CONTACT_MAILTO");
    expect(privacy).toContain("CONTACT_EMAIL");
    expect(privacy).not.toContain("@gmail.com");
    expect(privacy).toContain("krutledge.com");
    expect(terms).toContain("CONTACT_MAILTO");
    expect(terms).toContain("CONTACT_EMAIL");
    expect(terms).not.toContain("@gmail.com");
    expect(terms).toContain("krutledge.com");
    const layout = readSource("src/app/layout.tsx");
    const site = readSource("src/lib/site.ts");
    expect(layout).toContain("SITE_URL");
    expect(site).toContain("https://krutledge.com");
    expect(layout).toContain("application/ld+json");
    const robots = readSource("public/robots.txt");
    expect(robots).toContain("https://krutledge.com/sitemap.xml");
    expect(footer).toContain("<svg");
    expect(footer).toContain('href="/privacy/"');
    expect(footer).toContain('href="/terms/"');
    expect(footer).toContain('href="/feed.xml"');
    expect(footer).not.toContain("/llms.txt");
    expect(footer).not.toContain("JSON Feed");
    expect(footer).not.toContain("ML Engineer · Data Scientist");
    expect(home).toContain("https://www.linkedin.com/in/kevin-s-rutledge");
  });

  it("prevents Geist 700 faux-bold, restores button pointer cursors, defines dark --control-track, and removes global smooth scroll", () => {
    const css = readSource("src/app/globals.css");
    const layout = readSource("src/app/layout.tsx");

    expect(css).toMatch(/b,\s*strong\s*\{[\s\S]*font-weight:\s*600/);
    expect(css).toMatch(/button:not\(:disabled\)\s*\{[\s\S]*cursor:\s*pointer/);
    expect(css).toContain("--control-track:");
    expect(css).not.toContain("scroll-behavior: smooth");
    expect(css).toContain(".article-prose > :first-child");
    expect(css).not.toContain("Anthropic");
    expect(layout).not.toContain("0,6..72,500;");
  });

  it("keeps SiteHeader fit at 390px, preserves nav hover states, and fixes /demos redirect", () => {
    const header = readSource("src/components/SiteHeader.tsx");
    const redirects = readSource("public/_redirects");

    expect(header).not.toContain("min-[390px]:inline");
    expect(header).toContain("min-[420px]:inline");
    expect(header).not.toContain('color: active ? "var(--accent)"');
    expect(redirects).toContain("/demos /apps/ 301");
    expect(redirects).not.toContain("/explore/");
  });

  it("enforces tooltip confinement, fonts-loaded guard, zero legacy rgba tints, and minWidth/min-w-0 chart protection", () => {
    const canvas = readSource("src/components/EChartCanvas.tsx");
    expect(canvas).toContain("confine: true");
    expect(canvas).toContain('document.fonts.status !== "loaded"');

    for (const file of [
      "src/lib/charts.ts",
      "src/components/FleetExplorer.tsx",
      "src/components/ClassifierExplorer.tsx",
      "src/components/HeroPreview.tsx",
    ]) {
      expect(readSource(file), `${file} must derive tints via hexToRgba, not hardcoded rgba()`).not.toMatch(
        /rgba\(\s*\d+/,
      );
    }

    for (const file of [
      "src/components/SystemsScalingPanel.tsx",
      "src/components/HeroPreview.tsx",
    ]) {
      expect(readSource(file), `${file} must pass minWidth on dense charts`).toContain("minWidth={");
    }

    const tagmeme = readSource("src/components/TagmemeAnalyzer.tsx");
    expect(tagmeme).toMatch(/min-w-0[^>]*lg:col-span-7/);
  });

  it("keeps CaseStudyView baselines neutral, places CopyCommand in Case Study footer, and protects SlideDeck navigation", () => {
    const caseStudy = readSource("src/components/CaseStudyView.tsx");
    const projectPage = readSource("src/app/projects/[slug]/page.tsx");
    const overlay = readSource("src/components/SlideDeckOverlay.tsx");

    expect(caseStudy).not.toMatch(/text-\[var\(--positive\)\][^>]*>\{card\.baseline\}/);

    const headerPart = projectPage.split("</header>")[0] ?? "";
    const footerPart = projectPage.split("<footer")[1] ?? "";
    expect(headerPart).not.toContain("<CopyCommand");
    expect(footerPart).toContain("<CopyCommand");

    expect(overlay).toContain("max-height:780px");
    expect(overlay).not.toMatch(/<Link\b[^>]*onClick=\{onClose\}/);
    expect(overlay).toContain("project.externalLiveUrl");
    expect(projectPage).toContain("project.externalLiveUrl");
  });

  it("keeps lead callouts at text-lg (18px) across writing, notes, privacy, and terms", () => {
    for (const file of [
      "src/app/writing/[slug]/page.tsx",
      "src/app/notes/[slug]/page.tsx",
      "src/app/privacy/page.tsx",
      "src/app/terms/page.tsx",
    ]) {
      const text = readSource(file);
      expect(text, `${file} lead callout should use text-lg (18px)`).toMatch(
        /border-l-2[^"]*text-lg/,
      );
    }
  });

  it("separates Case Study companion reading from sequential pagination", () => {
    const projectPage = readSource("src/app/projects/[slug]/page.tsx");
    const footerPart = projectPage.split("<footer")[1] ?? "";
    expect(footerPart).toContain("← All Case Studies");
    expect(footerPart).toContain('aria-label="Case study pagination"');
  });

  it("embeds inline SVG schematics in articles, PRFC, and Tagmeme hero while keeping SlideDeck chrome data-driven", () => {
    const diagrams = readSource("src/components/ArticleDiagrams.tsx");
    const prfc = readSource("src/components/PrfcPanel.tsx");
    const hero = readSource("src/components/HeroPreview.tsx");
    const overlay = readSource("src/components/SlideDeckOverlay.tsx");
    const projectPage = readSource("src/app/projects/[slug]/page.tsx");

    expect((diagrams.match(/<svg\b/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect((prfc.match(/<svg\b/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(hero).toContain("Directional Contrast Axis");
    expect(hero).toContain("<svg");

    expect(overlay).not.toContain('"4 Pipeline Stages"');
    expect(overlay).not.toContain('"4 Coordination Boundaries"');
    expect(overlay).not.toContain("Expanse timings");
    expect(projectPage).not.toContain("SDSC Expanse timings");
  });

  it("centers SlideDeck stage against a symmetric max-w-6xl footer and docks Speaker Notes responsively", () => {
    const overlay = readSource("src/components/SlideDeckOverlay.tsx");

    expect(overlay).toContain("grid-cols-[1fr_auto_1fr]");
    expect(overlay).toContain("[scrollbar-gutter:stable_both-edges]");
    expect(overlay).toContain("my-auto");
    expect(overlay).toContain('aria-controls="slide-speaker-notes"');
    expect(overlay).toContain("aria-expanded={showNotes}");
    expect(overlay).toContain('id="slide-speaker-notes"');
    expect(overlay).toContain("xl:grid-cols-[minmax(0,1fr)_20rem]");
  });
});
