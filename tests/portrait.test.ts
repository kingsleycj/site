import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import sharp from "sharp";

const root = new URL("../public/images/", import.meta.url).pathname;

/** The alpha silhouette at the projection's cell size, as a 0/1 mask. */
async function silhouette(file: string, w = 224, h = 300) {
  const a = await sharp(root + file).ensureAlpha().resize(w, h, { fit: "fill", kernel: "lanczos3" }).extractChannel(3).raw().toBuffer();
  return Uint8Array.from(a, (v) => (v > 127 ? 1 : 0));
}

test("the colour and black-and-white cut-outs stay registered (silhouette IoU above 0.98)", async () => {
  // Measured 2026-12-18 at 0.9955. The reveal blends one into the other in place, so a replacement
  // photo that's cropped, scaled or shifted differently would tear at the silhouette.
  const [a, b] = await Promise.all([silhouette("kingsley-dark.png"), silhouette("kingsley-colored.png")]);
  let inter = 0, union = 0;
  for (let i = 0; i < a.length; i++) {
    inter += a[i] & b[i];
    union += a[i] | b[i];
  }
  const iou = inter / union;
  assert.ok(iou > 0.98, `silhouette IoU ${iou.toFixed(4)}`);
});

test("colour.webp is built at the photo's size, with alpha, and stays light", async () => {
  const file = root + "projection/colour.webp";
  const [colour, photo] = await Promise.all([sharp(file).metadata(), sharp(root + "projection/photo.webp").metadata()]);
  assert.equal(colour.width, 672);
  assert.equal(colour.height, 900);
  assert.equal(colour.width, photo.width);
  assert.equal(colour.height, photo.height);
  assert.ok(colour.hasAlpha, "colour.webp has no alpha");
  assert.ok(statSync(file).size <= 64 * 1024, `colour.webp is ${statSync(file).size} bytes`);
});

test("the projection's assets are never preloaded by the colour layer", () => {
  // The poster stays the LCP image: the colour photo mounts after idle and is never in server markup.
  const src = readFileSync(new URL("../components/stage/Projection.tsx", import.meta.url), "utf8");
  assert.ok(!/colour\.webp["'`]\s*,\s*\{\s*as:/.test(src), "colour.webp must not be preloaded");
  assert.match(src, /\{layer && \(/, "the colour layer only renders once mounted");
});
