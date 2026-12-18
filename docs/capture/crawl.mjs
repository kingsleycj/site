// Usage: node crawl.mjs <name> <startUrl> [maxPages]
// Finds same-origin pages (two levels), screenshots each first screen, and scores how visual it is.
import { chromium } from "playwright-core";
import fs from "node:fs";

const [name, start, maxArg = "30"] = process.argv.slice(2);
const out = `crawl/${name}`;
fs.mkdirSync(out, { recursive: true });
const origin = new URL(start).origin;
const SKIP = /(signin|sign-in|login|signup|register|host\/|privacy|terms|cookies|legal|\.pdf$|\.zip$|mailto:|tel:|\/cdn-cgi\/|\/api\/|download\/|\.dmg|\.exe|\.deb|\.AppImage)/i;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US",
  userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36" });
const page = await ctx.newPage();
const seen = new Set();
const queue = [new URL(start).href.replace(/#.*$/, "")];
const results = [];
while (queue.length && results.length < +maxArg) {
  const url = queue.shift();
  const key = url.replace(/\/$/, "");
  if (seen.has(key)) continue;
  seen.add(key);
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const info = await page.evaluate(() => {
      const H = document.documentElement.scrollHeight;
      const vis = (el) => { const r = el.getBoundingClientRect(); return r.width * r.height; };
      const imgs = [...document.querySelectorAll("img")].filter((i) => (i.naturalWidth || 0) > 200);
      const bg = [...document.querySelectorAll("body *")].filter((e) => getComputedStyle(e).backgroundImage.includes("url(")).length;
      const area = imgs.reduce((a, i) => a + vis(i), 0) + [...document.querySelectorAll("video, canvas, svg")].reduce((a, e) => a + Math.min(vis(e), 2e6), 0);
      return {
        title: document.title, H, imgs: imgs.length, videos: document.querySelectorAll("video").length, bg,
        areaPerScreen: Math.round(area / Math.max(1, H / 900) / 1000),
        links: [...document.querySelectorAll("a[href]")].map((a) => a.href),
      };
    });
    const i = String(results.length).padStart(2, "0");
    await page.screenshot({ path: `${out}/${i}.png` });
    results.push({ i, url, title: info.title, H: info.H, imgs: info.imgs, videos: info.videos, bg: info.bg, areaPerScreen: info.areaPerScreen });
    for (const l of info.links) {
      try {
        const u = new URL(l);
        if (u.origin !== origin || SKIP.test(u.href)) continue;
        u.hash = "";
        const k = u.href.replace(/\/$/, "");
        if (!seen.has(k) && !queue.includes(u.href)) queue.push(u.href);
      } catch {}
    }
  } catch (e) {
    results.push({ url, error: e.message.slice(0, 80) });
  }
}
fs.writeFileSync(`${out}/pages.json`, JSON.stringify(results, null, 1));
await browser.close();
for (const r of results) console.log(r.i ?? "--", r.error ? `ERR ${r.error}` : `${String(r.imgs).padStart(3)} img ${String(r.videos)} vid ${String(r.bg).padStart(3)} bg ${String(r.areaPerScreen).padStart(5)} k/scr  H=${r.H}`, r.url);
