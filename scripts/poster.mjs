/**
 * Builds the projection assets from public/images/kingsley-dark.png:
 *  - poster.webp: the portrait as a Bayer 8×8 ordered dither of silver dots, with the silhouette
 *    filled in stage black so it hides whatever sits behind it. First paint and the LCP image.
 *  - thumb.webp: a small dithered crop of the face for the rail tile.
 *  - cells.png: one pixel per dither cell (R = tone-mapped luminance, G = depth, A = alpha). The
 *    WebGL projection samples this with NEAREST filtering, so its dots land exactly where the
 *    poster's do. Depth only matters to the 3D stage's point field.
 *  - photo.webp: the continuous-tone portrait (tone-mapped) the follow spot resolves towards.
 * Run: node scripts/poster.mjs
 */
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { BAYER, PROJECTION } from "../lib/bayer.ts";

const SRC = "public/images/kingsley-dark.png";
const OUT = "public/images/projection";
mkdirSync(OUT, { recursive: true });

const CELLS_X = PROJECTION.cellsX; // 4 source px per cell
const CELLS_Y = PROJECTION.cellsY;
/** Tone curve: the photo is very dark (face around 0.15–0.7), so stretch 0.035–0.5 and lift the mids. */
const tone = (l) => Math.pow(Math.min(1, Math.max(0, (l - 0.035) / 0.47)), 0.62);
const lum = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

async function cells(w, h, region) {
  let img = sharp(SRC).ensureAlpha();
  if (region) img = img.extract(region);
  const { data } = await img.resize(w, h, { kernel: "cubic", fit: "fill" }).raw().toBuffer({ resolveWithObject: true });
  const L = new Float32Array(w * h);
  const A = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    L[i] = tone(lum(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]));
    A[i] = data[i * 4 + 3] / 255;
  }
  return { L, A };
}

async function silhouette(w, h, region) {
  let img = sharp(SRC).ensureAlpha();
  if (region) img = img.extract(region);
  const { data } = await img.resize(w, h, { kernel: "lanczos3", fit: "fill" }).extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  return data;
}

/** Renders dots into an RGBA buffer. */
async function render({ cx, cy, cell, radius, region, dot = [195, 200, 207], fill = [5, 5, 6] }) {
  const W = cx * cell;
  const H = cy * cell;
  const { L, A } = await cells(cx, cy, region);
  const sil = await silhouette(W, H, region);
  const out = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) {
    const j = Math.floor(y / cell);
    const fy = (y % cell) + 0.5 - cell / 2;
    for (let x = 0; x < W; x++) {
      const i = Math.floor(x / cell);
      const k = j * cx + i;
      const o = (y * W + x) * 4;
      const a = sil[y * W + x] / 255;
      let r = fill[0], g = fill[1], b = fill[2];
      const on = A[k] > 0.5 && L[k] > (BAYER[(j % 8) * 8 + (i % 8)] + 0.5) / 64;
      if (on) {
        const fx = (x % cell) + 0.5 - cell / 2;
        const d = Math.hypot(fx, fy);
        const cov = Math.min(1, Math.max(0, radius - d + 0.5));
        r = r + (dot[0] - r) * cov;
        g = g + (dot[1] - g) * cov;
        b = b + (dot[2] - b) * cov;
      }
      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
      out[o + 3] = Math.round(a * 255);
    }
  }
  return { buf: out, W, H, L, A };
}

const poster = await render({ cx: CELLS_X, cy: CELLS_Y, cell: 5, radius: 5 * PROJECTION.dot });
await sharp(poster.buf, { raw: { width: poster.W, height: poster.H, channels: 4 } })
  .webp({ lossless: true, effort: 6 })
  .toFile(`${OUT}/poster.webp`);

// The face for the rail tile: a square-ish crop around the head.
const face = { left: 210, top: 150, width: 476, height: 600 };
const thumb = await render({ cx: 80, cy: 100, cell: 3, radius: 1.05, region: face });
await sharp(thumb.buf, { raw: { width: thumb.W, height: thumb.H, channels: 4 } })
  .webp({ lossless: true, effort: 6 })
  .toFile(`${OUT}/thumb.webp`);

/** Separable box blur, run three times (close to a gaussian). */
function blur(src, w, h, r) {
  let a = Float32Array.from(src);
  let b = new Float32Array(w * h);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0, n = 0;
        for (let k = -r; k <= r; k++) {
          const xx = x + k;
          if (xx >= 0 && xx < w) {
            s += a[y * w + xx];
            n++;
          }
        }
        b[y * w + x] = s / n;
      }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0, n = 0;
        for (let k = -r; k <= r; k++) {
          const yy = y + k;
          if (yy >= 0 && yy < h) {
            s += b[yy * w + x];
            n++;
          }
        }
        a[y * w + x] = s / n;
      }
  }
  return a;
}

/**
 * Depth for the stage's point field (0 = the silhouette's edge plane, 1 = the nose). Three parts:
 *  - a dome from the heavily blurred silhouette, so the body rounds away towards its edges;
 *  - a head volume centred on the face (eyes around x 0.47, y 0.36), nose a little lower;
 *  - relief from the lightly blurred luminance: the lit forehead, nose, cheekbones and lips.
 * Edges sit at 0 so they never move when the camera turns: the name's tuck behind the shoulder holds.
 */
function depthMap(L, A, w, h) {
  const dome = blur(A, w, h, 16);
  const relief = blur(L, w, h, 2);
  const D = new Float32Array(w * h);
  let max = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (A[i] < 0.02) continue;
      const u = x / w, v = y / h;
      const head = Math.exp(-(((u - 0.475) / 0.2) ** 2 + ((v - 0.37) / 0.2) ** 2));
      const nose = Math.exp(-(((u - 0.48) / 0.06) ** 2 + ((v - 0.41) / 0.07) ** 2));
      const d = Math.max(0, (dome[i] - 0.5) * 2) * 0.42 + head * 0.36 + nose * 0.12 + relief[i] * head * 0.22;
      D[i] = d * Math.min(1, A[i] * 2);
      max = Math.max(max, D[i]);
    }
  for (let i = 0; i < D.length; i++) D[i] /= max || 1;
  return D;
}

// One texel per cell for the shader: R = tone, G = depth (the 3D stage), A = alpha.
const depth = depthMap(poster.L, poster.A, CELLS_X, CELLS_Y);
const tex = Buffer.alloc(CELLS_X * CELLS_Y * 4);
for (let i = 0; i < CELLS_X * CELLS_Y; i++) {
  tex[i * 4] = Math.round(poster.L[i] * 255);
  tex[i * 4 + 1] = Math.round(depth[i] * 255);
  tex[i * 4 + 2] = tex[i * 4];
  tex[i * 4 + 3] = Math.round(poster.A[i] * 255);
}
await sharp(tex, { raw: { width: CELLS_X, height: CELLS_Y, channels: 4 } }).png({ compressionLevel: 9 }).toFile(`${OUT}/cells.png`);

// Continuous tone, tone-mapped, for the follow spot.
const { data: pd, info: pi } = await sharp(SRC).ensureAlpha().resize(672, 900).raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < pi.width * pi.height; i++) {
  const v = Math.round(tone(lum(pd[i * 4], pd[i * 4 + 1], pd[i * 4 + 2])) * 255);
  pd[i * 4] = pd[i * 4 + 1] = pd[i * 4 + 2] = v;
}
await sharp(pd, { raw: { width: pi.width, height: pi.height, channels: 4 } }).webp({ quality: 78, alphaQuality: 90 }).toFile(`${OUT}/photo.webp`);

console.log(`poster ${poster.W}×${poster.H}, thumb ${thumb.W}×${thumb.H}, cells ${CELLS_X}×${CELLS_Y}`);

// A PNG of the poster for the share image (the OG renderer doesn't read WebP).
await sharp(`${OUT}/poster.webp`).resize(460).png({ compressionLevel: 9 }).toFile(`${OUT}/og-portrait.png`);
