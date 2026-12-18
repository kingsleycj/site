/**
 * Builds the projection assets from public/images/kingsley-dark.png:
 *  - poster.webp: the portrait as a Bayer 8×8 ordered dither of silver dots, with the silhouette
 *    filled in stage black so it hides whatever sits behind it. First paint and the LCP image.
 *  - thumb.webp: a small dithered crop of the face for the rail tile.
 *  - cells.png: one pixel per dither cell (R = tone-mapped luminance, G = depth, A = alpha). The
 *    WebGL projection samples this with NEAREST filtering, so its dots land exactly where the
 *    poster's do. Depth only matters to the 3D stage's point field.
 *  - photo.webp: the continuous-tone portrait (tone-mapped) the follow spot resolves towards.
 *  - colour.webp: public/images/kingsley-colored.png graded to the same tone, for the colour reveal.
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

/*
 * The colour photograph, graded to the projection's tone so the middle of the reveal (dots melted,
 * no colour yet) is a believable desaturated photo, not a brightness jump.
 *
 * Grading curve, measured 2026-12-18 inside the shared silhouette: the black-and-white cut-out's
 * luma is the colour photo's luma raised to 1.16 (mean error 0.010). So the grade is the projection's
 * own tone curve applied to L^1.16, with a soft shoulder above 0.72 where `tone` clips, so the
 * forehead keeps its texture in colour:
 *
 *   x = ((L^1.16 − 0.035) / 0.47)^0.62
 *   y = x ≤ 0.72 ? x : 0.72 + 0.28 · (1 − e^(−(x − 0.72) / 0.28))
 *
 * where L and y are Rec. 709 luma of sRGB values in 0..1. Luma is moved in Oklab: lightness is solved
 * (bisection) until the luma lands on y, and chroma scales by (L_new / L_old)^0.75, so lifted skin
 * keeps its warmth instead of turning ashy.
 *
 * Semi-transparent edge pixels still carry the brown backdrop the cut-out was made from, which is
 * lighter than the hair; graded, it became a bright outline. So before grading, they take their colour
 * from the nearest solid pixels (a few passes of dilation), and only their alpha is their own.
 */
const COLOUR_SRC = "public/images/kingsley-colored.png";
const GAMMA = 1.16;
const KNEE = 0.72;
const CHROMA_K = 0.75;
const grade = (l) => {
  const x = Math.pow(Math.max(0, (Math.pow(l, GAMMA) - 0.035) / 0.47), 0.62);
  return x <= KNEE ? x : KNEE + (1 - KNEE) * (1 - Math.exp(-(x - KNEE) / (1 - KNEE)));
};
const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const toSrgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
const unit = (v) => Math.min(1, Math.max(0, v));
const toOklab = (r, g, b) => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const fromOklab = (L, a, b) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
};
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

// Same size and fit as photo.webp: the two cut-outs register at this size (tests/portrait.test.ts).
const { data: cd, info: ci } = await sharp(COLOUR_SRC).ensureAlpha().resize(pi.width, pi.height, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });
{
  const W = ci.width, H = ci.height;
  const solid = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) solid[i] = cd[i * 4 + 3] >= 235 ? 1 : 0;
  for (let pass = 0; pass < 8; pass++) {
    const next = solid.slice();
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (solid[i] || cd[i * 4 + 3] === 0) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= W || yy >= H || !solid[yy * W + xx]) continue;
            const j = (yy * W + xx) * 4;
            r += cd[j];
            g += cd[j + 1];
            b += cd[j + 2];
            n++;
          }
        if (!n) continue;
        cd[i * 4] = r / n;
        cd[i * 4 + 1] = g / n;
        cd[i * 4 + 2] = b / n;
        next[i] = 1;
      }
    solid.set(next);
  }
  // Wisps no pass reached keep only a dark grey.
  for (let i = 0; i < W * H; i++)
    if (!solid[i] && cd[i * 4 + 3] > 0) cd[i * 4] = cd[i * 4 + 1] = cd[i * 4 + 2] = Math.round(luma(cd[i * 4], cd[i * 4 + 1], cd[i * 4 + 2]) * (cd[i * 4 + 3] / 255));
}
let matchErr = 0;
let matchN = 0;
for (let i = 0; i < ci.width * ci.height; i++) {
  const o = i * 4;
  const a = cd[o + 3] / 255;
  if (a === 0) {
    cd[o] = cd[o + 1] = cd[o + 2] = 0;
    continue;
  }
  const r = cd[o] / 255, g = cd[o + 1] / 255, b = cd[o + 2] / 255;
  const l0 = luma(r, g, b);
  const target = grade(l0);
  const [L, A, B] = toOklab(toLinear(r), toLinear(g), toLinear(b));
  let lo = 0, hi = 1, out = [r, g, b];
  for (let k = 0; k < 18; k++) {
    const mid = (lo + hi) / 2;
    const s = L > 1e-4 ? Math.pow(mid / L, CHROMA_K) : 1;
    out = fromOklab(mid, A * s, B * s).map((v) => toSrgb(unit(v)));
    if (luma(...out) < target) lo = mid;
    else hi = mid;
  }
  cd[o] = Math.round(out[0] * 255);
  cd[o + 1] = Math.round(out[1] * 255);
  cd[o + 2] = Math.round(out[2] * 255);
  if (a > 0.98 && pd[o + 3] > 250) {
    matchErr += Math.abs(luma(...out) - pd[o] / 255);
    matchN++;
  }
}
await sharp(cd, { raw: { width: ci.width, height: ci.height, channels: 4 } })
  .webp({ quality: 74, alphaQuality: 80, effort: 6, smartSubsample: true })
  .toFile(`${OUT}/colour.webp`);
console.log(`colour ${ci.width}×${ci.height}, mean luma difference from photo.webp ${(matchErr / matchN).toFixed(3)}`);

console.log(`poster ${poster.W}×${poster.H}, thumb ${thumb.W}×${thumb.H}, cells ${CELLS_X}×${CELLS_Y}`);

// A PNG of the poster for the share image (the OG renderer doesn't read WebP).
await sharp(`${OUT}/poster.webp`).resize(460).png({ compressionLevel: 9 }).toFile(`${OUT}/og-portrait.png`);
