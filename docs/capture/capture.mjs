// Usage: node capture.mjs <name> <url> <outdir> <schemes: dark,light> [maxFrames]
// For each scheme: desktop (1440x900) + mobile (390x844 @2x) first screen, per-section frames, full page.
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const [name, url, outdir, schemesArg = "dark,light", maxArg = "12"] = process.argv.slice(2);
const schemes = schemesArg.split(",");
const maxFrames = +maxArg;
fs.mkdirSync(outdir, { recursive: true });
const browser = await chromium.launch();
const UA_DESK = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36";
const UA_MOB = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

async function dismissBanners(page) {
  for (const label of [/^accept all$/i, /^accept$/i, /^got it$/i, /^allow all$/i, /^ok$/i, /^agree$/i, /^only necessary$/i, /^reject all$/i, /^decline$/i]) {
    const b = page.getByRole("button", { name: label }).first();
    if (await b.isVisible().catch(() => false)) {
      await b.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(400);
      return;
    }
  }
}

async function settle(page, vh) {
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += Math.round(vh * 0.6)) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(220);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(800);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1500);
  return page.evaluate(() => document.documentElement.scrollHeight);
}

async function run(scheme, kind) {
  const mobile = kind === "mobile";
  const vw = mobile ? 390 : 1440, vh = mobile ? 844 : 900;
  const ctx = await browser.newContext({
    viewport: { width: vw, height: vh },
    deviceScaleFactor: mobile ? 2 : +(process.env.DESK_DSF || 1),
    isMobile: mobile,
    hasTouch: mobile,
    userAgent: mobile ? UA_MOB : UA_DESK,
    colorScheme: scheme,
    reducedMotion: "no-preference",
    locale: "en-US",
  });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(2500);
  await dismissBanners(page);
  const H = await settle(page, vh);
  const base = path.join(outdir, `${name}-${kind}-${scheme}`);
  await page.screenshot({ path: `${base}.png` });
  const n = Math.min(maxFrames, Math.ceil(H / vh));
  for (let i = 1; i < n; i++) {
    await page.evaluate((yy) => window.scrollTo(0, yy), i * vh);
    await page.waitForTimeout(1300);
    await page.screenshot({ path: `${base}-${String(i).padStart(2, "0")}.png` });
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1200);
  if (process.env.FULL_MODE === "tall") {
    // Some pages (embedded video) render blank in a stitched full-page shot; a viewport as tall as the page renders everything.
    await page.setViewportSize({ width: vw, height: H });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${base}-full.png` });
  } else if (process.env.FULL_MODE !== "none") {
    await page.screenshot({ path: `${base}-full.png`, fullPage: true });
  }
  await ctx.close();
  return { scheme, kind, H, frames: n };
}

const results = [];
for (const s of schemes) for (const k of (process.env.KINDS || "desktop,mobile").split(",")) results.push(await run(s, k).catch((e) => ({ s, k, error: e.message })));
await browser.close();
console.log(name, JSON.stringify(results));
