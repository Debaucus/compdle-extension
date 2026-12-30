import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = resolve(__dirname, "../public/icons");
mkdirSync(iconsDir, { recursive: true });

// Compdle Split 2x2 Tangerine Emoji palette (matches packages/shared/src/theme.ts)
const TILES = [
  [0x4c, 0xa1, 0x54], // top-left: Wordle Green (#4CA154)
  [0xea, 0x58, 0x0c], // top-right: Tangerine (#EA580C)
  [0x02, 0x84, 0xc7], // bottom-left: Ocean Blue (#0284C7)
  [0x8b, 0x5c, 0xf6], // bottom-right: Connections Purple (#8B5CF6)
];

// Pixel-aligned geometry per size so edges sit cleanly on pixel boundaries
// and rounded corners never clip into 45-degree diamonds at 16px/32px.
const GEOMETRY = {
  16: { pad: 1, gap: 2, tileSize: 6, tileRadius: 1.2 },
  32: { pad: 2, gap: 2, tileSize: 13, tileRadius: 3.25 },
  48: { pad: 3, gap: 3, tileSize: 19.5, tileRadius: 4.875 },
  128: { pad: 8, gap: 8, tileSize: 52, tileRadius: 13 },
};

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function insideRoundedRectF(px, py, x, y, w, h, r) {
  if (px < x || px > x + w || py < y || py > y + h) return false;
  const cx = px < x + r ? x + r : px > x + w - r ? x + w - r : px;
  const cy = py < y + r ? y + r : py > y + h - r ? y + h - r : py;
  if (cx === px && cy === py) return true;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= r * r;
}

function renderIconPng(size) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  const geom = GEOMETRY[size] ?? {
    pad: (4 / 64) * size,
    gap: (4 / 64) * size,
    tileSize: (26 / 64) * size,
    tileRadius: (6.5 / 64) * size,
  };
  const { pad, gap, tileSize, tileRadius } = geom;

  const rects = [
    { x: pad, y: pad, rgb: TILES[0] },
    { x: pad + tileSize + gap, y: pad, rgb: TILES[1] },
    { x: pad, y: pad + tileSize + gap, rgb: TILES[2] },
    { x: pad + tileSize + gap, y: pad + tileSize + gap, rgb: TILES[3] },
  ];

  const SAMPLES = 8; // 8x8 supersampling per pixel for crisp anti-aliased edges
  const invSamples = 1 / (SAMPLES * SAMPLES);

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let hitCount = 0;

      for (let sy = 0; sy < SAMPLES; sy++) {
        const py = y + (sy + 0.5) / SAMPLES;
        for (let sx = 0; sx < SAMPLES; sx++) {
          const px = x + (sx + 0.5) / SAMPLES;
          for (const rect of rects) {
            if (
              insideRoundedRectF(
                px,
                py,
                rect.x,
                rect.y,
                tileSize,
                tileSize,
                tileRadius,
              )
            ) {
              rSum += rect.rgb[0];
              gSum += rect.rgb[1];
              bSum += rect.rgb[2];
              hitCount++;
              break;
            }
          }
        }
      }

      const offset = rowStart + 1 + x * 4;
      if (hitCount === 0) {
        raw[offset] = 0;
        raw[offset + 1] = 0;
        raw[offset + 2] = 0;
        raw[offset + 3] = 0;
      } else {
        raw[offset] = Math.round(rSum / hitCount);
        raw[offset + 1] = Math.round(gSum / hitCount);
        raw[offset + 2] = Math.round(bSum / hitCount);
        raw[offset + 3] = Math.round(hitCount * invSamples * 255);
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const compressed = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", compressed),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

for (const size of [16, 32, 48, 128]) {
  writeFileSync(resolve(iconsDir, `icon-${size}.png`), renderIconPng(size));
}
console.log("Generated Compdle extension icons in public/icons/");
