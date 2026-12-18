import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DARK_PALETTE, LIGHT_PALETTE } from "@/lib/charts";

const WCAG_AA_NORMAL_TEXT = 4.5;
const WCAG_AAA_BODY_TEXT = 7.0;
const APCA_PRIMARY_BODY_FLOOR = 85;
const APCA_MUTED_UI_FLOOR = 60;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

function apcaLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  const y = 0.2126729 * Math.pow(r, 2.4) + 0.7151522 * Math.pow(g, 2.4) + 0.072175 * Math.pow(b, 2.4);
  return y > 0.022 ? y : y + Math.pow(0.022 - y, 1.414);
}

/** APCA-W3 (0.0.98G-4g) perceptual lightness contrast magnitude |Lc|. */
function apcaContrastMagnitude(foreground: string, background: string): number {
  const yTxt = apcaLuminance(foreground);
  const yBg = apcaLuminance(background);
  if (Math.abs(yBg - yTxt) < 0.0005) {
    return 0;
  }
  if (yBg > yTxt) {
    const sapc = (Math.pow(yBg, 0.56) - Math.pow(yTxt, 0.57)) * 1.14;
    return sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  }
  const sapc = (Math.pow(yBg, 0.65) - Math.pow(yTxt, 0.62)) * 1.14;
  return sapc > -0.1 ? 0 : Math.abs((sapc + 0.027) * 100);
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrastRatio(foreground: string, background: string): number {
  const l1 = relativeLuminance(foreground);
  const l2 = relativeLuminance(background);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function parseCssBlock(css: string, selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`));
  if (!match?.[1]) {
    throw new Error(`Missing CSS token block for ${selector}`);
  }
  const tokens: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const tokenMatch = line.match(/^\s*(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/);
    if (tokenMatch?.[1] && tokenMatch[2]) {
      tokens[tokenMatch[1]] = tokenMatch[2].toLowerCase();
    }
  }
  return tokens;
}

describe("theme contrast and chart palette alignment", () => {
  const cssPath = path.join(process.cwd(), "src/app/globals.css");
  const css = fs.readFileSync(cssPath, "utf8");
  const light = parseCssBlock(css, ":root");
  const dark = parseCssBlock(css, '[data-theme="dark"]');

  it("meets WCAG AAA for primary prose and WCAG AA across all semantic light and dark pairs", () => {
    for (const [themeName, tokens] of [
      ["light", light],
      ["dark", dark],
    ] as const) {
      expect(contrastRatio(tokens["--ink"]!, tokens["--bg"]!), `${themeName} ink/bg`).toBeGreaterThanOrEqual(
        WCAG_AAA_BODY_TEXT,
      );
      expect(
        contrastRatio(tokens["--ink"]!, tokens["--surface"]!),
        `${themeName} ink/surface`,
      ).toBeGreaterThanOrEqual(WCAG_AAA_BODY_TEXT);
      expect(
        contrastRatio(tokens["--ink"]!, tokens["--code-bg"]!),
        `${themeName} ink/code`,
      ).toBeGreaterThanOrEqual(WCAG_AAA_BODY_TEXT);

      const aaPairs: Array<[string, string, string]> = [
        ["muted/bg", tokens["--ink-muted"]!, tokens["--bg"]!],
        ["muted/surface", tokens["--ink-muted"]!, tokens["--surface"]!],
        ["accent/bg", tokens["--accent"]!, tokens["--bg"]!],
        ["accent/surface", tokens["--accent"]!, tokens["--surface"]!],
        ["accent/accent-soft", tokens["--accent"]!, tokens["--accent-soft"]!],
        ["solid-ink/accent", tokens["--solid-ink"]!, tokens["--accent"]!],
        ["solid-ink/positive", tokens["--solid-ink"]!, tokens["--positive"]!],
        ["solid-ink/danger", tokens["--solid-ink"]!, tokens["--danger"]!],
        ["positive/bg", tokens["--positive"]!, tokens["--bg"]!],
        ["positive/positive-soft", tokens["--positive"]!, tokens["--positive-soft"]!],
        ["warning/bg", tokens["--warning"]!, tokens["--bg"]!],
        ["warning/warning-soft", tokens["--warning"]!, tokens["--warning-soft"]!],
        ["danger/bg", tokens["--danger"]!, tokens["--bg"]!],
        ["danger/danger-soft", tokens["--danger"]!, tokens["--danger-soft"]!],
      ];

      for (const [label, fg, bg] of aaPairs) {
        expect(
          contrastRatio(fg, bg),
          `${themeName} ${label} (${fg} on ${bg})`,
        ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT);
      }
    }
  });

  it("keeps ECharts light and dark palettes aligned with CSS tokens and WCAG AA on chart surfaces", () => {
    for (const [label, palette, cssTokens] of [
      ["light", LIGHT_PALETTE, light],
      ["dark", DARK_PALETTE, dark],
    ] as const) {
      expect(palette.ink.toLowerCase()).toBe(cssTokens["--ink"]);
      expect(palette.muted.toLowerCase()).toBe(cssTokens["--ink-muted"]);
      expect(palette.accent.toLowerCase()).toBe(cssTokens["--accent"]);
      expect(palette.positive.toLowerCase()).toBe(cssTokens["--positive"]);
      expect(palette.warning.toLowerCase()).toBe(cssTokens["--warning"]);
      expect(palette.danger.toLowerCase()).toBe(cssTokens["--danger"]);

      for (const [name, fg] of [
        ["ink", palette.ink],
        ["muted", palette.muted],
        ["accent", palette.accent],
        ["positive", palette.positive],
        ["warning", palette.warning],
        ["danger", palette.danger],
      ] as const) {
        expect(
          contrastRatio(fg, palette.surface),
          `${label} chart ${name} on surface`,
        ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT);
      }
      expect(palette.solidInk.toLowerCase()).toBe(cssTokens["--solid-ink"]);
    }
  });

  it("meets APCA perceptual contrast floors in both light and dark modes and uses matte surfaces", () => {
    for (const [themeName, tokens] of [
      ["light", light],
      ["dark", dark],
    ] as const) {
      expect(
        apcaContrastMagnitude(tokens["--ink"]!, tokens["--bg"]!),
        `${themeName} APCA ink/bg`,
      ).toBeGreaterThanOrEqual(APCA_PRIMARY_BODY_FLOOR);
      expect(
        apcaContrastMagnitude(tokens["--ink"]!, tokens["--surface"]!),
        `${themeName} APCA ink/surface`,
      ).toBeGreaterThanOrEqual(APCA_PRIMARY_BODY_FLOOR);
      expect(
        apcaContrastMagnitude(tokens["--ink-muted"]!, tokens["--bg"]!),
        `${themeName} APCA muted/bg`,
      ).toBeGreaterThanOrEqual(APCA_MUTED_UI_FLOOR);
      expect(
        apcaContrastMagnitude(tokens["--ink-muted"]!, tokens["--surface"]!),
        `${themeName} APCA muted/surface`,
      ).toBeGreaterThanOrEqual(APCA_MUTED_UI_FLOOR);
      expect(
        apcaContrastMagnitude(tokens["--accent"]!, tokens["--surface"]!),
        `${themeName} APCA accent/surface`,
      ).toBeGreaterThanOrEqual(APCA_MUTED_UI_FLOOR);
    }

    const fleetSource = fs.readFileSync(
      path.join(process.cwd(), "src/components/FleetExplorer.tsx"),
      "utf8",
    );
    expect(fleetSource).not.toContain('color: "#ffffff"');

    const heroSource = fs.readFileSync(
      path.join(process.cwd(), "src/components/HeroPreview.tsx"),
      "utf8",
    );
    expect(heroSource).not.toContain("opacity-75");

    const headerSource = fs.readFileSync(
      path.join(process.cwd(), "src/components/SiteHeader.tsx"),
      "utf8",
    );
    expect(headerSource).not.toContain("backdrop-blur");
    expect(headerSource).not.toContain("/90");

    const footerSource = fs.readFileSync(
      path.join(process.cwd(), "src/components/SiteFooter.tsx"),
      "utf8",
    );
    expect(footerSource).not.toContain("/50");
  });
});
