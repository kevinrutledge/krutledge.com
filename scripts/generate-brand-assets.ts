/**
 * Deterministic generator for Kevin Rutledge's Editorial Transitional Serif KR mark:
 * - Display Master: high thick-thin stroke contrast with crisp hairlines and wedge serifs
 *   (used for BrandMark.tsx, apple-icon.png 180x180, icon-192.png, and icon-512.png)
 * - Micro Optical Master: optically thickened hairlines and serifs so 16x16 and 32x32 browser
 *   tabs stay crisp without ghosting (used for icon.svg and multi-size favicon.ico)
 */

import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import zlib from "node:zlib";
import { SITE_NAME, SITE_TITLE } from "../src/lib/site.ts";

const PUBLIC_DIR = path.join(process.cwd(), "public");

const TILE_BG = [23, 27, 35] as const; // #171b23
const TILE_BORDER = [53, 63, 82] as const; // #353f52
const K_LIGHT_ON_DARK = [228, 234, 245] as const; // #e4eaf5
const R_LIGHT_ON_DARK = [152, 188, 255] as const; // #98bcff

type Point = readonly [number, number];

function sampleCubic(
  p0: Point,
  p1: Point,
  p2: Point,
  p3: Point,
  steps = 28,
): Point[] {
  const pts: Point[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x =
      u * u * u * p0[0] +
      3 * u * u * t * p1[0] +
      3 * u * t * t * p2[0] +
      t * t * t * p3[0];
    const y =
      u * u * u * p0[1] +
      3 * u * u * t * p1[1] +
      3 * u * t * t * p2[1] +
      t * t * t * p3[1];
    pts.push([x, y]);
  }
  return pts;
}

// Display Master polygons shared with BrandMark.tsx
const DISPLAY_K_POLY: readonly Point[] = [
  [1.6, 4],
  [8.4, 4],
  [8.4, 5.2],
  [6.9, 5.5],
  [6.9, 14.2],
  [15.4, 5.3],
  [14.1, 5.1],
  [14.1, 4],
  [20.1, 4],
  [20.1, 5.2],
  [18.5, 5.4],
  [11, 13.5],
  [19.8, 26.5],
  [21, 26.8],
  [21, 28],
  [14.5, 28],
  [14.5, 26.8],
  [15.7, 26.5],
  [8.2, 15.9],
  [6.9, 17.2],
  [6.9, 26.5],
  [8.4, 26.8],
  [8.4, 28],
  [1.6, 28],
  [1.6, 26.8],
  [3.1, 26.5],
  [3.1, 5.5],
  [1.6, 5.2],
];

const DISPLAY_R_POLY: readonly Point[] = [
  [21.4, 4],
  [22.8, 4],
  ...sampleCubic([22.8, 4], [27, 4], [29.6, 6.4], [29.6, 10.4]),
  ...sampleCubic([29.6, 10.4], [29.6, 14.3], [27.1, 16.7], [23.1, 17]),
  [29, 26.5],
  [30.4, 26.8],
  [30.4, 28],
  [23.2, 28],
  [23.2, 26.8],
  [24.4, 26.5],
  [14.6, 14.3],
  [21.8, 14.3],
  ...sampleCubic([21.8, 14.3], [24, 14.3], [25.1, 12.7], [25.1, 10.3]),
  ...sampleCubic([25.1, 10.3], [25.1, 7.7], [23.8, 5.9], [21.5, 5.9]),
  [19.6, 5.9],
];

// Micro Optical Master polygons (optically thickened hairlines & serifs for 16x16 / 32x32)
const MICRO_K_POLY: readonly Point[] = [
  [1.4, 4],
  [8.6, 4],
  [8.6, 5.6],
  [7.1, 5.9],
  [7.1, 13.8],
  [14.8, 5.7],
  [13.6, 5.5],
  [13.6, 4],
  [20.2, 4],
  [20.2, 5.6],
  [18.6, 5.8],
  [11.2, 13.8],
  [19.8, 26.1],
  [21, 26.4],
  [21, 28],
  [14.2, 28],
  [14.2, 26.4],
  [15.4, 26.1],
  [8.3, 16.2],
  [7.1, 17.5],
  [7.1, 26.1],
  [8.6, 26.4],
  [8.6, 28],
  [1.4, 28],
  [1.4, 26.4],
  [2.9, 26.1],
  [2.9, 5.9],
  [1.4, 5.6],
];

const MICRO_R_POLY: readonly Point[] = [
  [21.3, 4],
  [22.8, 4],
  ...sampleCubic([22.8, 4], [27.2, 4], [29.8, 6.5], [29.8, 10.5]),
  ...sampleCubic([29.8, 10.5], [29.8, 14.5], [27.2, 17.1], [23.2, 17.4]),
  [29, 26.1],
  [30.4, 26.4],
  [30.4, 28],
  [23, 28],
  [23, 26.4],
  [24.2, 26.1],
  [14.5, 14.1],
  [21.7, 14.1],
  ...sampleCubic([21.7, 14.1], [23.8, 14.1], [24.8, 12.6], [24.8, 10.4]),
  ...sampleCubic([24.8, 10.4], [24.8, 8.2], [23.6, 6.7], [21.5, 6.7]),
  [19.4, 6.7],
];

interface RenderOptions {
  fullBleed?: boolean;
  glyphScale?: number;
  samples?: number;
  micro?: boolean;
}

function pointInPolygon(px: number, py: number, poly: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    const intersects =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

function sdRoundedBox(
  px: number,
  py: number,
  cx: number,
  cy: number,
  hx: number,
  hy: number,
  radius: number,
): number {
  const qx = Math.abs(px - cx) - hx + radius;
  const qy = Math.abs(py - cy) - hy + radius;
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius
  );
}

function sampleTilePixel(
  gx: number,
  gy: number,
  fullBleed: boolean,
  glyphScale: number,
  micro: boolean,
): [number, number, number, number] {
  const sx = 16 + (gx - 16) / glyphScale;
  const sy = 16 + (gy - 16) / glyphScale;

  let r: number = TILE_BG[0];
  let g: number = TILE_BG[1];
  let b: number = TILE_BG[2];

  if (!fullBleed) {
    const outerD = sdRoundedBox(gx, gy, 16, 16, 15.6, 15.6, 6.8);
    if (outerD > 0) {
      return [0, 0, 0, 0];
    }
    const innerD = sdRoundedBox(gx, gy, 16, 16, 14.6, 14.6, 5.8);
    if (innerD > 0) {
      r = TILE_BORDER[0];
      g = TILE_BORDER[1];
      b = TILE_BORDER[2];
    }
  }

  const kPoly = micro ? MICRO_K_POLY : DISPLAY_K_POLY;
  const rPoly = micro ? MICRO_R_POLY : DISPLAY_R_POLY;

  if (pointInPolygon(sx, sy, kPoly)) {
    return [K_LIGHT_ON_DARK[0], K_LIGHT_ON_DARK[1], K_LIGHT_ON_DARK[2], 255];
  }
  if (pointInPolygon(sx, sy, rPoly)) {
    return [R_LIGHT_ON_DARK[0], R_LIGHT_ON_DARK[1], R_LIGHT_ON_DARK[2], 255];
  }

  return [r, g, b, 255];
}

function renderRgba(size: number, options: RenderOptions = {}): Buffer {
  const fullBleed = options.fullBleed ?? false;
  const glyphScale = options.glyphScale ?? 0.76;
  const samples = options.samples ?? 6;
  const micro = options.micro ?? false;
  const pixels = Buffer.alloc(size * size * 4);
  const invSamples = 1 / (samples * samples);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let pr = 0;
      let pg = 0;
      let pb = 0;
      let pa = 0;

      for (let sy = 0; sy < samples; sy++) {
        const gy = ((y + (sy + 0.5) / samples) / size) * 32;
        for (let sx = 0; sx < samples; sx++) {
          const gx = ((x + (sx + 0.5) / samples) / size) * 32;
          const [sr, sg, sb, sa] = sampleTilePixel(gx, gy, fullBleed, glyphScale, micro);
          const aNorm = sa / 255;
          pr += sr * aNorm;
          pg += sg * aNorm;
          pb += sb * aNorm;
          pa += aNorm;
        }
      }

      const alpha = pa * invSamples;
      const idx = (y * size + x) * 4;
      if (alpha > 0) {
        pixels[idx] = Math.min(255, Math.round(pr / pa));
        pixels[idx + 1] = Math.min(255, Math.round(pg / pa));
        pixels[idx + 2] = Math.min(255, Math.round(pb / pa));
        pixels[idx + 3] = Math.min(255, Math.round(alpha * 255));
      }
    }
  }

  return pixels;
}

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width: number, height: number, rgba: Buffer): Buffer {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function encodeIco(entries: ReadonlyArray<{ size: number; png: Buffer }>): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);

  const dirEntries: Buffer[] = [];
  let offset = 6 + entries.length * 16;

  for (const { size, png } of entries) {
    const entry = Buffer.alloc(16);
    entry[0] = size >= 256 ? 0 : size;
    entry[1] = size >= 256 ? 0 : size;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += png.length;
  }

  return Buffer.concat([header, ...dirEntries, ...entries.map((item) => item.png)]);
}

function buildAdaptiveSvg(): string {
  // Micro Optical Master for crisp 16px/32px browser tab rendering with adaptive light/dark fills.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <style>
    .mark-k { fill: #1a1f26; }
    .mark-r { fill: #1e50c8; }
    @media (prefers-color-scheme: dark) {
      .mark-k { fill: #e4eaf5; }
      .mark-r { fill: #98bcff; }
    }
  </style>
  <path class="mark-k" d="M1.4 4H8.6V5.6L7.1 5.9V13.8L14.8 5.7L13.6 5.5V4H20.2V5.6L18.6 5.8L11.2 13.8L19.8 26.1L21 26.4V28H14.2V26.4L15.4 26.1L8.3 16.2L7.1 17.5V26.1L8.6 26.4V28H1.4V26.4L2.9 26.1V5.9L1.4 5.6Z"/>
  <path class="mark-r" d="M21.3 4H22.8C27.2 4 29.8 6.5 29.8 10.5C29.8 14.5 27.2 17.1 23.2 17.4L29 26.1L30.4 26.4V28H23V26.4L24.2 26.1L14.5 14.1H21.7C23.8 14.1 24.8 12.6 24.8 10.4C24.8 8.2 23.6 6.7 21.5 6.7H19.4Z"/>
</svg>
`;
}

function buildWebManifest(): string {
  return `${JSON.stringify(
    {
      name: SITE_TITLE,
      short_name: SITE_NAME,
      start_url: "/",
      display: "standalone",
      background_color: "#f6f7f8",
      theme_color: "#f6f7f8",
      icons: [
        {
          src: "/icon-192.png",
          sizes: "192x192",
          type: "image/png",
          purpose: "any maskable",
        },
        {
          src: "/icon-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any maskable",
        },
      ],
    },
    null,
    2,
  )}\n`;
}

fs.mkdirSync(PUBLIC_DIR, { recursive: true });
fs.writeFileSync(path.join(PUBLIC_DIR, "icon.svg"), buildAdaptiveSvg(), "utf8");

// Multi-size favicon.ico uses the Micro Optical Master for crisp 16px/32px hairlines.
const png16 = encodePng(
  16,
  16,
  renderRgba(16, { fullBleed: false, glyphScale: 0.78, samples: 8, micro: true }),
);
const png32 = encodePng(
  32,
  32,
  renderRgba(32, { fullBleed: false, glyphScale: 0.76, samples: 8, micro: true }),
);
fs.writeFileSync(
  path.join(PUBLIC_DIR, "favicon.ico"),
  encodeIco([
    { size: 16, png: png16 },
    { size: 32, png: png32 },
  ]),
);

// Large OS/manifest icons use the full Display Master inside the Apple HIG safe zone.
const png180 = encodePng(
  180,
  180,
  renderRgba(180, { fullBleed: true, glyphScale: 0.74, samples: 4, micro: false }),
);
fs.writeFileSync(path.join(PUBLIC_DIR, "apple-icon.png"), png180);

const png192 = encodePng(
  192,
  192,
  renderRgba(192, { fullBleed: false, glyphScale: 0.76, samples: 4, micro: false }),
);
fs.writeFileSync(path.join(PUBLIC_DIR, "icon-192.png"), png192);

const png512 = encodePng(
  512,
  512,
  renderRgba(512, { fullBleed: false, glyphScale: 0.76, samples: 4, micro: false }),
);
fs.writeFileSync(path.join(PUBLIC_DIR, "icon-512.png"), png512);

fs.writeFileSync(path.join(PUBLIC_DIR, "manifest.webmanifest"), buildWebManifest(), "utf8");

process.stdout.write(
  "Generated Editorial Transitional Serif KR brand suite (Display + Micro optical masters) in public/.\n",
);
