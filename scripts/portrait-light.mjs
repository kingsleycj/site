/**
 * The portrait for the light theme: the colour photograph instead of the inverted projection,
 * which read as a photographic negative with the house lights up.
 *
 * - Fitted to the projection's exact frame (the two photos are registered), so the name still
 *   tucks behind the same shoulder line.
 * - Saturation down to 85%, so it sits with the black and silver rather than shouting.
 * - Edge pixels the cut-out left half-transparent still carry the lighter backdrop it was cut
 *   from, which shows as a rim. Each takes the colour of the solid pixels next to it instead.
 *
 * Run with `npm run poster`.
 */
import sharp from "sharp";
import { statSync } from "node:fs";

const SRC = "public/images/kingsley-colored.png";
const OUT = "public/images/projection/portrait-light.webp";
const W = 1120;
const H = 1500;

const { data, info } = await sharp(SRC).ensureAlpha().resize(W, H, { fit: "fill" }).modulate({ saturation: 0.85 }).raw().toBuffer({ resolveWithObject: true });

const solid = (i) => data[i * 4 + 3] >= 250;
const out = Buffer.from(data);
const R = 3;
for (let y = 0; y < info.height; y++) {
  for (let x = 0; x < info.width; x++) {
    const i = y * info.width + x;
    const a = data[i * 4 + 3];
    if (a === 0 || a >= 250) continue;
    let r = 0, g = 0, b = 0, n = 0;
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= info.width || yy >= info.height) continue;
        const j = yy * info.width + xx;
        if (!solid(j)) continue;
        r += data[j * 4]; g += data[j * 4 + 1]; b += data[j * 4 + 2]; n++;
      }
    }
    if (n) {
      out[i * 4] = Math.round(r / n);
      out[i * 4 + 1] = Math.round(g / n);
      out[i * 4 + 2] = Math.round(b / n);
    }
  }
}

await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(OUT);
console.log(`portrait-light ${info.width}×${info.height}, ${Math.round(statSync(OUT).size / 1024)} KB`);
