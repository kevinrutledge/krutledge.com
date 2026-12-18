import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { describe, expect, it } from "vitest";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readPngHeader(filePath: string): {
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  firstPixelAlpha: number;
} {
  const buf = fs.readFileSync(filePath);
  expect(buf.subarray(0, 8).equals(PNG_SIGNATURE), `${filePath} valid PNG signature`).toBe(true);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const bitDepth = buf[24]!;
  const colorType = buf[25]!;

  // Decompress IDAT chunks to verify corner opacity on RGBA (colorType 6) images.
  const idatChunks: Buffer[] = [];
  let offset = 8;
  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString("ascii");
    if (type === "IDAT") {
      idatChunks.push(buf.subarray(offset + 8, offset + 8 + length));
    }
    offset += 12 + length;
  }
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  // Scanline 0 starts with a 1-byte filter flag; RGBA pixel 0 alpha is byte index 4.
  const firstPixelAlpha = colorType === 6 ? raw[4]! : 255;

  return { width, height, bitDepth, colorType, firstPixelAlpha };
}

describe("brand mark, adaptive favicon suite, and footer legal notice", () => {
  it("ships an adaptive geometric SVG favicon without font-dependent text elements", () => {
    const svgPath = path.join(PUBLIC_DIR, "icon.svg");
    const svg = fs.readFileSync(svgPath, "utf8");

    expect(svg).toContain('viewBox="0 0 32 32"');
    expect(svg).toContain("@media (prefers-color-scheme: dark)");
    expect(svg).toContain('class="mark-k"');
    expect(svg).toContain('class="mark-r"');
    expect(svg).not.toContain("<text");
  });

  it("ships a multi-size 16x16 + 32x32 favicon.ico and opaque 180/192/512 PNG icons", () => {
    const ico = fs.readFileSync(path.join(PUBLIC_DIR, "favicon.ico"));
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    const entryCount = ico.readUInt16LE(4);
    expect(entryCount).toBe(2);

    const sizes = new Set<number>();
    for (let i = 0; i < entryCount; i++) {
      const entryOffset = 6 + i * 16;
      sizes.add(ico[entryOffset]!);
    }
    expect(sizes.has(16)).toBe(true);
    expect(sizes.has(32)).toBe(true);

    const apple = readPngHeader(path.join(PUBLIC_DIR, "apple-icon.png"));
    expect(apple.width).toBe(180);
    expect(apple.height).toBe(180);
    expect(apple.firstPixelAlpha).toBe(255);

    const icon192 = readPngHeader(path.join(PUBLIC_DIR, "icon-192.png"));
    expect(icon192.width).toBe(192);
    expect(icon192.height).toBe(192);

    const icon512 = readPngHeader(path.join(PUBLIC_DIR, "icon-512.png"));
    expect(icon512.width).toBe(512);
    expect(icon512.height).toBe(512);
  });

  it("ships a valid manifest.webmanifest wired into layout metadata without the sizes='any' trap", () => {
    const manifestRaw = fs.readFileSync(path.join(PUBLIC_DIR, "manifest.webmanifest"), "utf8");
    const manifest = JSON.parse(manifestRaw) as {
      name: string;
      short_name: string;
      theme_color: string;
      icons: Array<{ src: string; sizes: string; type: string }>;
    };

    expect(manifest.name).toContain("Kevin Rutledge");
    expect(manifest.theme_color).toBe("#f6f7f8");
    expect(manifest.icons.map((i) => i.src)).toContain("/icon-192.png");
    expect(manifest.icons.map((i) => i.src)).toContain("/icon-512.png");

    const layout = fs.readFileSync(path.join(process.cwd(), "src/app/layout.tsx"), "utf8");
    expect(layout).toContain('manifest: "/manifest.webmanifest"');
    expect(layout).toContain('url: "/icon.svg"');
    expect(layout).toContain('url: "/favicon.ico"');
    expect(layout).toContain('sizes: "32x32"');
    expect(layout).toContain('url: "/apple-icon.png"');
    expect(layout).not.toContain('sizes: "any"');
  });

  it("renders BrandMark in header and footer with standard copyright notice", () => {
    const header = fs.readFileSync(
      path.join(process.cwd(), "src/components/SiteHeader.tsx"),
      "utf8",
    );
    const footer = fs.readFileSync(
      path.join(process.cwd(), "src/components/SiteFooter.tsx"),
      "utf8",
    );

    expect(header).toContain("BrandMark");
    expect(footer).toContain("BrandMark");
    expect(footer).toContain("© 2026 Kevin Rutledge");
    expect(footer).not.toMatch(/[™®]/);
  });
});
