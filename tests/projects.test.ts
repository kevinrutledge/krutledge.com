import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  InteractiveWidgetKindSchema,
  ProjectCaseStudySchema,
  ProjectItemSchema,
} from "@/contracts/showcase";
import { FLEET_DATA } from "@/domains/fleet/model";
import { renderInlineMathText, renderLatexToHtml } from "@/lib/math";
import {
  ALL_PROJECTS,
  FEATURED_PROJECTS,
  getProjectBySlug,
} from "@/lib/projects";
import { getAllEntries } from "@/lib/writing";

describe("project catalog", () => {
  it("validates every project entry against ProjectItemSchema and ProjectCaseStudySchema", () => {
    expect(ALL_PROJECTS.length).toBeGreaterThanOrEqual(7);
    for (const entry of ALL_PROJECTS) {
      expect(() => ProjectItemSchema.parse(entry)).not.toThrow();
      expect(() => ProjectCaseStudySchema.parse(entry)).not.toThrow();
    }
  });

  it("derives FEATURED_PROJECTS cleanly from ALL_PROJECTS without hardcoding a fixed length", () => {
    expect(FEATURED_PROJECTS.length).toBeGreaterThanOrEqual(4);
    expect(FEATURED_PROJECTS).toEqual(ALL_PROJECTS.filter((project) => project.featured));
    expect(FEATURED_PROJECTS.every((project) => project.featured)).toBe(true);
  });

  it("enforces complete 6-beat Assertion-Evidence presentation decks", () => {
    for (const project of ALL_PROJECTS) {
      expect(project.whiteboard.impactHeadline.length).toBeGreaterThan(0);
      expect(project.whiteboard.constraints.length).toBeGreaterThanOrEqual(1);

      const statuses = project.tradeoffs.options.map((opt) => opt.status);
      expect(statuses).toContain("chosen");
      expect(project.tradeoffs.options.length).toBeGreaterThanOrEqual(2);

      expect(project.architecture.layers.length).toBeGreaterThanOrEqual(3);
      expect(project.evidence.cards.length).toBeGreaterThanOrEqual(2);
      expect(project.interactiveWidget).toBeTruthy();

      expect(project.failureAudit.assertionTitle.length).toBeGreaterThan(0);
      expect(project.failureAudit.deltaBadge.length).toBeGreaterThan(0);

      expect(project.takeHome.points.length).toBeGreaterThanOrEqual(2);

      expect(project.deckVisuals.beforeAfter.beforeValue.length).toBeGreaterThan(0);
      expect(project.deckVisuals.beforeAfter.afterValue.length).toBeGreaterThan(0);
      expect(project.deckVisuals.whiteboardNodes.length).toBeGreaterThanOrEqual(3);
      expect(project.deckVisuals.matrixColumns).toHaveLength(3);
      expect(project.deckVisuals.matrixRows.length).toBeGreaterThanOrEqual(2);
      expect(project.deckVisuals.matrixRows.some((row) => row.status === "chosen")).toBe(true);
      expect(project.deckVisuals.auditSteps).toHaveLength(3);
      expect(project.deckVisuals.takeawayTiles).toHaveLength(3);
    }
    expect(getProjectBySlug("does-not-exist")).toBeUndefined();
  });

  it("keeps verified technical facts aligned with source repositories", () => {
    const classifier = getProjectBySlug("job-posting-classifier")!;
    expect(classifier.stack).toContain("SQLite");
    expect(classifier.stack).not.toContain("PostgreSQL");
    expect(JSON.stringify(classifier)).not.toMatch(/quantized ONNX|ensemble of quantized/i);

    const tagmeme = getProjectBySlug("tagmeme")!;
    expect(tagmeme.stack).toContain("SciPy");
    expect(tagmeme.stack).not.toContain("Pydantic");
    expect(JSON.stringify(tagmeme)).toMatch(/14/);

    const chocobo = getProjectBySlug("ffxiv-chocobo-racing-calculator")!;
    expect(chocobo.depthTier).toBe("compact");
    expect(chocobo.technicalDetails?.items.length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(chocobo)).not.toMatch(/IEEE|allele|covering count/i);
    expect(JSON.stringify(chocobo)).toMatch(/8r - 361|Rank 1/i);

    const prfc = getProjectBySlug("prfc-outreach")!;
    expect(prfc.depthTier).toBe("compact");
    expect(prfc.stack.join(" ")).toMatch(/MariaDB|MySQL/i);
    expect(prfc.stack).not.toContain("PostgreSQL");
    expect(JSON.stringify(prfc)).toMatch(/303|MariaDB/i);

    const systems = getProjectBySlug("distributed-systems-ml-scaling")!;
    expect(systems.architecture.layout).toBe("portfolio");
    expect(systems.takeHome.repoAccess).toBe("private-coursework");
    expect(systems.takeHome.privateAccessNote).toBeTruthy();
    expect(JSON.stringify(systems)).toMatch(/Paxos/i);
    expect(JSON.stringify(systems)).toMatch(/7\.99x/);
    for (const layer of systems.architecture.layers) {
      expect(layer.sourceUrl).toBeUndefined();
    }
  });

  it("deep-links every local kevinrutledge blob path to a real file when sibling repos exist", () => {
    const workspaceRoot = path.resolve(process.cwd(), "..");
    const blobPattern = /^https:\/\/github\.com\/kevinrutledge\/([^/]+)\/blob\/main\/(.+)$/;

    for (const project of ALL_PROJECTS) {
      for (const layer of project.architecture.layers) {
        if (!layer.sourceUrl) {
          continue;
        }
        const match = layer.sourceUrl.match(blobPattern);
        if (!match) {
          continue;
        }
        const [, repoName, relativePath] = match;
        const localRepoDir = path.join(workspaceRoot, repoName!);
        if (!fs.existsSync(localRepoDir)) {
          continue;
        }
        const targetFile = path.join(localRepoDir, relativePath!);
        expect(fs.existsSync(targetFile), `Missing linked file: ${targetFile}`).toBe(true);
      }
    }
  });

  it("enforces catalog scalability invariants, widget wiring, data parity, and valid companion links", async () => {
    const slugs = ALL_PROJECTS.map((project) => project.slug);
    expect(new Set(slugs).size).toBe(slugs.length);

    const entries = await getAllEntries();
    const entryRoutes = new Set(
      entries.map((entry) => `/${entry.kind === "notes" ? "notes" : "writing"}/${entry.slug}/`),
    );

    const widgetSource = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "InteractiveWidget.tsx"),
      "utf8",
    );
    for (const kind of InteractiveWidgetKindSchema.options) {
      expect(widgetSource, `InteractiveWidget.tsx must handle "${kind}"`).toContain(`case "${kind}":`);
    }

    for (const project of ALL_PROJECTS) {
      const layerIds = project.architecture.layers.map((layer) => layer.id);
      expect(new Set(layerIds).size).toBe(layerIds.length);

      const optionNames = project.tradeoffs.options.map((opt) => opt.name);
      expect(new Set(optionNames).size).toBe(optionNames.length);
      expect(project.tradeoffs.options.filter((opt) => opt.status === "chosen")).toHaveLength(1);

      expect(project.deckVisuals.matrixRows).toHaveLength(project.tradeoffs.options.length);
      expect(project.deckVisuals.matrixRows.filter((row) => row.status === "chosen")).toHaveLength(1);

      expect(Boolean(project.liveAppPath && project.externalLiveUrl)).toBe(false);

      if (project.takeHome.repoAccess === "private-coursework") {
        expect(project.takeHome.privateNotePath).toBeTruthy();
        expect(entryRoutes.has(project.takeHome.privateNotePath!)).toBe(true);
      } else {
        expect(project.githubUrl).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+$/);
      }
    }

    // Data-to-prose parity check for committed JSON artifacts.
    const fleetProject = getProjectBySlug("drive-fleet-reliability")!;
    expect(FLEET_DATA.hazardComparison.weibullDeviance).toBe(948);
    expect(JSON.stringify(fleetProject)).toContain(String(FLEET_DATA.hazardComparison.weibullDeviance));
    expect(JSON.stringify(fleetProject)).not.toContain("949");

    // Verify COMPANION_WRITING links in projects/[slug]/page.tsx point to existing projects and entries.
    const projectPageSource = fs.readFileSync(
      path.join(process.cwd(), "src", "app", "projects", "[slug]", "page.tsx"),
      "utf8",
    );
    const companionHrefMatches = [
      ...projectPageSource.matchAll(/href:\s*"(\/(?:writing|notes)\/[^"]+)"/g),
    ].map((match) => match[1]!);
    expect(companionHrefMatches.length).toBeGreaterThanOrEqual(3);
    for (const href of companionHrefMatches) {
      expect(entryRoutes.has(href), `Companion writing link does not exist: ${href}`).toBe(true);
    }
  });

  it("renders finalized case-study formulas with KaTeX and forbids raw ASCII math in plain prose", () => {
    const chocobo = getProjectBySlug("ffxiv-chocobo-racing-calculator")!;
    expect(chocobo.keyFormula).toBeTruthy();

    const rawAsciiMathPattern = /sum\(\(|n_1\.\.n_4|\b10\^\d+\b|\bc_i\b/;
    for (const project of ALL_PROJECTS) {
      if (project.keyFormula) {
        const displayHtml = renderLatexToHtml(project.keyFormula.latex, true);
        expect(displayHtml).toContain("katex-display");
        expect(displayHtml).not.toContain("katex-error");

        const attrHtml = renderInlineMathText(project.keyFormula.attribution);
        expect(attrHtml).not.toContain("katex-error");
      }

      if (project.technicalDetails) {
        for (const item of project.technicalDetails.items) {
          const rendered = renderInlineMathText(item);
          expect(rendered).not.toContain("katex-error");
          const stripped = item.replace(/\$[^$]+\$/g, "");
          expect(stripped, `Raw ASCII math outside $...$ in ${project.slug}`).not.toMatch(
            rawAsciiMathPattern,
          );
        }
      }

      const plainNarrative = [
        project.oneLineSummary,
        project.headlineMetric,
        project.metricMeaning,
        project.takeaway,
        project.whiteboard.situation,
        project.whiteboard.complication,
        project.whiteboard.coreQuestion,
        ...project.whiteboard.constraints,
        ...project.tradeoffs.options.flatMap((o) => [o.mechanism, o.upside, o.costOrRisk]),
        project.failureAudit.whatLookedGreen,
        project.failureAudit.whatTheAuditCaught,
        project.failureAudit.howItWasFixed,
      ].join("\n");

      expect(plainNarrative, `Raw ASCII math in ${project.slug} plain prose`).not.toMatch(
        rawAsciiMathPattern,
      );
    }
  });
});
