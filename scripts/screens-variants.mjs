/**
 * Smaller copies of every screen on the board and in the reel: w600 and w1200 beside each original
 * (only where the original is wider). Full-page captures are cropped to a long strip (at most
 * 1 : 3.2) first, because the board shows them as strips and some are taller than a GPU texture.
 * Screenshots are only resized and cropped, never tinted or filtered.
 * Runs before `dev` and `build`; skips anything already up to date. Output is git-ignored.
 */
import sharp from "sharp";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { dirname } from "node:path";
import { clusters, screens, screenPath } from "../content/screens.ts";

const PUBLIC = new URL("../public", import.meta.url).pathname;
const WIDTHS = [600, 1200];
export const FULL_ASPECT = 3.2;

const jobs = [];
for (const [slug, names] of Object.entries(clusters)) {
  for (const name of names) {
    const s = screens[slug].find((x) => x.file === screenPath(slug, name));
    if (!s) continue;
    for (const w of WIDTHS) {
      if (w >= s.width && s.kind !== "full") continue;
      jobs.push({ s, w, out: `${PUBLIC}/screens/board/${slug}/w${w}/${name}.webp` });
    }
  }
}

let made = 0;
await Promise.all(
  jobs.map(async ({ s, w, out }) => {
    const src = PUBLIC + s.file;
    if (existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs) return;
    mkdirSync(dirname(out), { recursive: true });
    let img = sharp(src);
    if (s.kind === "full") {
      const h = Math.min(s.height, Math.round(s.width * FULL_ASPECT));
      img = img.extract({ left: 0, top: 0, width: s.width, height: h });
    }
    await img.resize({ width: Math.min(w, s.width), withoutEnlargement: true }).webp({ quality: w <= 600 ? 72 : 80, effort: 4 }).toFile(out);
    made++;
  }),
);
console.log(`screens: ${made} variants written, ${jobs.length - made} up to date`);
