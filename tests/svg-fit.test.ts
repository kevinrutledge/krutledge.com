import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

interface RectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TextNode {
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
  fontSize: number;
  isMono: boolean;
  isBold: boolean;
  text: string;
}

function decodeEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function estimateTextWidth(node: TextNode): number {
  const baseFactor = node.isMono ? 0.62 : 0.56;
  const weightFactor = node.isBold ? 1.04 : 1.0;
  return node.text.length * node.fontSize * baseFactor * weightFactor;
}

function extractStaticRects(svgBlock: string): RectBox[] {
  const rects: RectBox[] = [];
  const regex = /<rect\b([^>]*)\/>/g;
  for (const match of svgBlock.matchAll(regex)) {
    const attrs = match[1];
    if (!attrs) continue;
    const x = Number(attrs.match(/\bx="([\d.]+)"/)?.[1]);
    const y = Number(attrs.match(/\by="([\d.]+)"/)?.[1]);
    const width = Number(attrs.match(/\bwidth="([\d.]+)"/)?.[1]);
    const height = Number(attrs.match(/\bheight="([\d.]+)"/)?.[1]);
    if ([x, y, width, height].every((v) => Number.isFinite(v)) && width >= 80 && height >= 24) {
      rects.push({ x, y, width, height });
    }
  }
  return rects;
}

function extractStaticTexts(svgBlock: string): TextNode[] {
  const nodes: TextNode[] = [];
  const regex = /<text\b([^>]*)>([\s\S]*?)<\/text>/g;
  for (const match of svgBlock.matchAll(regex)) {
    const attrs = match[1];
    const bodyMatch = match[2];
    if (!attrs || bodyMatch === undefined) continue;
    const rawBody = bodyMatch.trim();
    if (rawBody.includes("{") && !rawBody.includes("?")) {
      continue;
    }
    const x = Number(attrs.match(/\bx="([\d.]+)"/)?.[1]);
    const y = Number(attrs.match(/\by="([\d.]+)"/)?.[1]);
    const fontSize = Number(attrs.match(/\bfontSize="([\d.]+)"/)?.[1] ?? "12");
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      continue;
    }
    const anchor = (attrs.match(/\btextAnchor="(start|middle|end)"/)?.[1] ?? "start") as
      | "start"
      | "middle"
      | "end";
    const isMono = attrs.includes("FONT_MONO");
    const weight = Number(attrs.match(/\bfontWeight="(\d+)"/)?.[1] ?? "400");
    const isBold = weight >= 600;

    // Expand simple ternary strings like {isFixed ? "A" : "B"} so both branches are checked.
    const ternaryMatch = rawBody.match(/\?\s*"([^"]+)"\s*:\s*"([^"]+)"/);
    const variants: string[] =
      ternaryMatch?.[1] && ternaryMatch[2] ? [ternaryMatch[1], ternaryMatch[2]] : [rawBody];

    for (const variant of variants) {
      const cleaned = decodeEntities(variant.replace(/\s+/g, " ").trim());
      if (cleaned.length > 0) {
        nodes.push({ x, y, anchor, fontSize, isMono, isBold, text: cleaned });
      }
    }
  }
  return nodes;
}

function checkSvgFile(relativePath: string): string[] {
  const source = fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");
  const svgBlocks = source.match(/<svg\b[\s\S]*?<\/svg>/g) ?? [];
  const violations: string[] = [];
  const MIN_PAD = 10;

  svgBlocks.forEach((svg, index) => {
    const viewBoxMatch = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    const viewWidth = viewBoxMatch ? Number(viewBoxMatch[1]) : 760;
    const rects = extractStaticRects(svg);
    const texts = extractStaticTexts(svg);

    for (const node of texts) {
      const estWidth = estimateTextWidth(node);
      const left =
        node.anchor === "middle"
          ? node.x - estWidth / 2
          : node.anchor === "end"
            ? node.x - estWidth
            : node.x;
      const right = left + estWidth;

      if (left < 4 || right > viewWidth - 4) {
        violations.push(
          `${relativePath} svg#${index + 1}: "${node.text}" overflows viewBox [0..${viewWidth}] (${left.toFixed(1)}..${right.toFixed(1)})`,
        );
      }

      // Find the tightest enclosing rect containing this text node's baseline anchor.
      const containers = rects
        .filter(
          (r) =>
            node.x >= r.x &&
            node.x <= r.x + r.width &&
            node.y >= r.y &&
            node.y <= r.y + r.height,
        )
        .sort((a, b) => a.width * a.height - b.width * b.height);

      const box = containers[0];
      if (!box) {
        const textTop = node.y - node.fontSize * 0.85;
        const textBottom = node.y + 2;
        for (const r of rects) {
          const overlapsX = right + 4 > r.x && left - 4 < r.x + r.width;
          const overlapsY = textBottom > r.y && textTop < r.y + r.height;
          if (overlapsX && overlapsY) {
            violations.push(
              `${relativePath} svg#${index + 1}: standalone "${node.text}" collides with rect [x=${r.x}, y=${r.y}, w=${r.width}, h=${r.height}]`,
            );
          }
        }
        continue;
      }

      if (left < box.x + MIN_PAD || right > box.x + box.width - MIN_PAD) {
        violations.push(
          `${relativePath} svg#${index + 1}: "${node.text}" (est ${estWidth.toFixed(0)}px) overflows rect [x=${box.x}, w=${box.width}]`,
        );
      }
    }
  });

  return violations;
}

describe("inline SVG diagram text fit and padding", () => {
  it("keeps every static SVG text label comfortably inside its enclosing box and viewBox", () => {
    const violations = [
      ...checkSvgFile("src/components/ArticleDiagrams.tsx"),
      ...checkSvgFile("src/components/PrfcPanel.tsx"),
    ];
    expect(violations).toEqual([]);
  });
});
