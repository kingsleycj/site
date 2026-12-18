// Converts the captures into public/screens: refreshed legacy files (same names the current site uses)
// plus a per-product board set under public/screens/board/<slug>/ and a manifest for the rebuild.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const sharp = createRequire(import.meta.url)("sharp");

const ROOT = process.env.SCREENS_ROOT || "/Users/kingsleycj/Development/personal/site/public/screens";
const C1 = "cap"; // desktop @1x + mobile @2x, full pages
const C2 = "cap2"; // desktop @2x
const BOARD = path.join(ROOT, "board");
const jobs = [];
const manifest = { generated: "2026-12-18", note: "", projects: {} };

const ls = (dir, re) => fs.readdirSync(dir).filter((f) => re.test(f)).sort();
const idx = (f) => {
  const m = f.match(/-(\d\d)\.png$/);
  return m ? +m[1] : 0;
};

function add(out, src, opts) {
  jobs.push({ out, src, ...opts });
}
function record(slug, site, item) {
  manifest.projects[slug] ??= { site, items: [] };
  const base = path.basename(item.file, ".webp");
  if ((picks[slug] || []).includes(base)) item.pick = true;
  manifest.projects[slug].items.push(item);
}

// ---------- legacy names (keep the current site working with fresh images) ----------
const legacy = [
  // [legacyPrefix, captureDir, captureName, schemesAvailable, legacySchemes]
  ["humstage", "humstage", "humstage", ["dark"], ["dark", "light"]],
  ["humstage-download", "humstage", "humstage-download", ["dark"], ["dark", "light"]],
  ["dojopay", "dojopay", "dojopay", ["dark"], ["dark", "light"]],
  ["vibecraft", "vibecraft", "vibecraft", ["dark", "light"], ["dark", "light"]],
  ["imago", "imago", "imago", ["dark", "light"], ["dark", "light"]],
  ["imago-work", "imago", "imago-work", ["light"], ["light"]],
  ["harmonykloud", "harmonykloud", "harmonykloud", ["light"], ["light"]],
];
for (const [prefix, dir, name, have, want] of legacy) {
  for (const s of want) {
    const src = have.includes(s) ? s : have[0];
    add(`${ROOT}/${prefix}-desktop-${s}.webp`, `${C2}/${dir}/${name}-desktop-${src}.png`, { w: 1600, q: 80 });
    add(`${ROOT}/${prefix}-mobile-${s}.webp`, `${C1}/${dir}/${name}-mobile-${src}.png`, { w: 780, q: 80 });
    if (prefix === "humstage") {
      // Scroll-driven page: a full-page shot is mostly empty pins, so stack the first section frames instead.
      add(`${ROOT}/${prefix}-desktop-${s}-full.webp`, null, {
        stack: [0, 1, 2, 3, 4, 5].map((i) => `${C1}/${dir}/${name}-desktop-${src}${i ? `-${String(i).padStart(2, "0")}` : ""}.png`),
        w: 1200,
        cropH: 4200,
        q: 78,
      });
    } else {
      // HarmonyKloud: stop above the section that shows product UI.
      add(`${ROOT}/${prefix}-desktop-${s}-full.webp`, `${C1}/${dir}/${name}-desktop-${src}-full.png`, { w: 1200, cropH: prefix === "harmonykloud" ? 1500 : 4200, q: 78 });
    }
  }
}

// ---------- board set ----------
const boardSpec = [
  // slug, site, [page, captureDir, captureName, url, schemes(desktop), mobileSchemes, exclude{desktop:[],mobile:[]}, full?]
  ["humstage", "https://humstage.app", [
    ["home", "humstage", "humstage", "https://humstage.app/", ["dark"], ["dark"], {}, false],
    ["features", "humstage", "humstage-features", "https://humstage.app/features", ["dark"], ["dark"], {}, true],
    ["how", "humstage", "humstage-how", "https://humstage.app/how", ["dark"], ["dark"], {}, true],
    ["download", "humstage", "humstage-download", "https://humstage.app/download", ["dark"], ["dark"], {}, true],
    ["docs", "humstage", "humstage-docs", "https://humstage.app/docs", ["dark"], ["dark"], {}, false],
    ["contact", "humstage", "humstage-contact", "https://humstage.app/contact", ["dark"], ["dark"], {}, false],
    ["faq", "humstage", "humstage-faq", "https://humstage.app/faq", ["dark"], [], {}, false],
    ["docs-ai-assistants", "humstage", "humstage-docs-ai", "https://humstage.app/docs/claude-chatgpt", ["dark"], [], {}, false],
  ]],
  ["vibecraft", "https://vibecraft.today", [["home", "vibecraft", "vibecraft", "https://vibecraft.today/", ["dark", "light"], ["dark"], {}, true]]],
  ["dojopay", "https://dojopay.vercel.app", [["home", "dojopay", "dojopay", "https://dojopay.vercel.app/", ["dark"], ["dark"], {}, true]]],
  ["deteck", "https://deteck.ng", [
    ["home", "deteck", "deteck", "https://deteck.ng/", ["dark"], ["dark"], {}, true],
    ["check", "deteck", "deteck-check", "https://deteck.ng/check", ["dark"], ["dark"], { mobile: [1] }, false],
    ["business", "deteck", "deteck-business", "https://deteck.ng/business", ["dark"], ["dark"], { mobile: [1] }, false],
    ["scan", "deteck", "deteck-scan", "https://deteck.ng/scan", ["dark"], [], {}, false],
    ["developers", "deteck", "deteck-developers", "https://deteck.ng/developers", ["dark"], [], {}, false],
  ]],
  ["imago-dynamics-media", "https://imagodynamicsmedia.com", [
    ["home", "imago", "imago", "https://imagodynamicsmedia.com/", ["dark", "light"], ["dark"], {}, "tall"],
    ["work", "imago", "imago-work", "https://imagodynamicsmedia.com/work", ["light"], ["light"], {}, true],
    // Footer-only frames are left out.
    ["about", "imago", "imago-about", "https://imagodynamicsmedia.com/about", ["dark"], ["dark"], { desktop: [4, 5] }, "tall"],
    ["team", "imago", "imago-about-team", "https://imagodynamicsmedia.com/about/team", ["dark"], ["dark"], { desktop: [3] }, "tall"],
    ["insights", "imago", "imago-insights", "https://imagodynamicsmedia.com/insights", ["dark"], ["dark"], { desktop: [4] }, "tall"],
    ["case-fastcash", "imago", "imago-fastcash", "https://imagodynamicsmedia.com/work/fastcash-global", ["dark"], ["dark"], {}, "tall"],
    ["philosophy", "imago", "imago-philosophy", "https://imagodynamicsmedia.com/about/philosophy", ["dark"], [], { desktop: [3] }, "tall"],
    ["services", "imago", "imago-services", "https://imagodynamicsmedia.com/services", ["dark"], [], {}, "tall"],
    ["creative-production", "imago", "imago-creative", "https://imagodynamicsmedia.com/services/creative-production", ["dark"], [], { desktop: [3] }, false],
    ["insight-founders", "imago", "imago-founders", "https://imagodynamicsmedia.com/insights/founders-on-camera", ["dark"], ["dark"], { desktop: [5] }, false],
    ["insight-perception", "imago", "imago-perception", "https://imagodynamicsmedia.com/insights/perception-gap", ["dark"], ["dark"], { desktop: [5] }, false],
    ["insight-video-shoot", "imago", "imago-videoshoot", "https://imagodynamicsmedia.com/insights/preparing-for-a-brand-video-shoot", ["dark"], [], {}, false],
    ["insight-video-ads", "imago", "imago-videoads", "https://imagodynamicsmedia.com/insights/video-advertising-nigeria", ["dark"], [], {}, false],
  ]],
  // HarmonyKloud: public marketing site only. Frames with product UI mockups or a named testimonial are left out.
  ["harmonykloud-website", "https://harmonykloud.com", [
    ["home", "harmonykloud", "harmonykloud", "https://harmonykloud.com/", ["light"], ["light"], { desktop: [2, 3, 7], mobile: [3] }, false],
    // First screens only, and only pages whose first screen has photography and no product UI.
    ["overview", "harmonykloud", "harmonykloud-overview", "https://harmonykloud.com/overview", ["light"], [], {}, false],
    ["about", "harmonykloud", "harmonykloud-about", "https://harmonykloud.com/about-us", ["light"], [], {}, false],
    ["pricing", "harmonykloud", "harmonykloud-pricing", "https://harmonykloud.com/plan-and-pricing", ["light"], [], {}, false],
    ["help", "harmonykloud", "harmonykloud-help", "https://harmonykloud.com/help-center", ["light"], [], {}, false],
    ["security", "harmonykloud", "harmonykloud-security", "https://harmonykloud.com/security-and-compliance", ["light"], [], {}, false],
    ["hipaa", "harmonykloud", "harmonykloud-hipaa", "https://harmonykloud.com/hipaa-compliant", ["light"], [], {}, false],
    ["client-portal", "harmonykloud", "harmonykloud-portal", "https://harmonykloud.com/client-portal-info", ["light"], [], {}, false],
    ["faq", "harmonykloud", "harmonykloud-faq", "https://harmonykloud.com/faq", ["light"], [], {}, false],
  ]],
];
const twoSchemes = new Set(["vibecraft", "imago-dynamics-media"]);
// The visually strongest frames (photography, bold type, product in use). The rebuild leads clusters and the reel's live feed with these.
const picks = {
  humstage: ["home-desktop-00", "home-desktop-02", "home-desktop-04", "home-desktop-05", "home-desktop-06", "home-desktop-08", "home-desktop-09", "home-desktop-10", "home-desktop-11", "contact-desktop-01", "docs-desktop-00", "download-desktop-00", "features-desktop-00", "home-mobile-00", "home-mobile-03"],
  vibecraft: ["home-desktop-dark-00", "home-desktop-dark-01", "home-desktop-dark-02", "home-desktop-dark-04", "home-desktop-dark-05", "home-desktop-dark-08", "home-desktop-light-00"],
  dojopay: ["home-desktop-00", "home-desktop-01", "home-desktop-02", "home-desktop-04"],
  deteck: ["home-desktop-00", "home-desktop-02", "home-desktop-03", "home-desktop-04", "check-desktop-00", "business-desktop-00"],
  "imago-dynamics-media": ["home-desktop-dark-00", "home-desktop-dark-01", "home-desktop-light-00", "about-desktop-dark-00", "team-desktop-dark-00", "team-desktop-dark-01", "case-fastcash-desktop-dark-01", "insights-desktop-dark-01", "insights-desktop-dark-02", "insight-founders-desktop-dark-01", "insight-perception-desktop-dark-00", "insight-video-ads-desktop-dark-01", "insight-video-shoot-desktop-dark-01", "philosophy-desktop-dark-00", "team-mobile-02", "team-mobile-03", "team-mobile-04"],
  "harmonykloud-website": ["home-desktop-00", "overview-desktop-00", "about-desktop-00", "security-desktop-00", "hipaa-desktop-00", "client-portal-desktop-00", "help-desktop-00"],
  "search-beam": ["results", "extensions-gnome"],
  "simbi-ai-bot": ["telegram"],
  "gngn-token": ["repo"],
};

for (const [slug, site, pages] of boardSpec) {
  for (const [page, dir, name, url, dSchemes, mSchemes, ex, full] of pages) {
    for (const s of dSchemes) {
      const tag = twoSchemes.has(slug) ? `-${s}` : "";
      for (const f of ls(`${C2}/${dir}`, new RegExp(`^${name}-desktop-${s}(-\\d\\d)?\\.png$`))) {
        const i = idx(f);
        if ((ex.desktop || []).includes(i)) continue;
        const file = `${page}-desktop${tag}-${String(i).padStart(2, "0")}.webp`;
        add(`${BOARD}/${slug}/${file}`, `${C2}/${dir}/${f}`, { w: 1600, q: 72 });
        record(slug, site, { file: `/screens/board/${slug}/${file}`, page, url, device: "desktop", scheme: twoSchemes.has(slug) ? s : null, kind: "frame", index: i });
      }
      if (full) {
        const file = `${page}-desktop${tag}-full.webp`;
        const src = full === "tall" ? `${C1}/${dir}/${name}-desktop-${s}-full.png` : `${C2}/${dir}/${name}-desktop-${s}-full.png`;
        add(`${BOARD}/${slug}/${file}`, src, { w: 1200, q: 66 });
        record(slug, site, { file: `/screens/board/${slug}/${file}`, page, url, device: "desktop", scheme: twoSchemes.has(slug) ? s : null, kind: "full" });
      }
    }
    for (const s of mSchemes) {
      for (const f of ls(`${C1}/${dir}`, new RegExp(`^${name}-mobile-${s}(-\\d\\d)?\\.png$`))) {
        const i = idx(f);
        if ((ex.mobile || []).includes(i)) continue;
        const file = `${page}-mobile-${String(i).padStart(2, "0")}.webp`;
        add(`${BOARD}/${slug}/${file}`, `${C1}/${dir}/${f}`, { w: 780, q: 72 });
        record(slug, site, { file: `/screens/board/${slug}/${file}`, page, url, device: "mobile", scheme: twoSchemes.has(slug) ? s : null, kind: "frame", index: i });
      }
    }
  }
}

// Real public artifacts for the projects that have no website of their own.
const artifacts = [
  ["gngn-token", "https://github.com/kingsleycj/gnaira-token", "repo", "cap/extra/gngn-repo.png", 1800],
  ["simbi-ai-bot", "https://t.me/simbi_ai_bot", "telegram", "cap/extra/simbi-telegram.png", 1800],
  ["simbi-ai-bot", "https://github.com/kingsleycj/simbi-bot", "repo", "cap/extra/simbi-repo.png", 1800],
  ["search-beam", "https://extensions.gnome.org/extension/11602/search-beam/", "extensions-gnome", "cap/extra/searchbeam-ego.png", 1800],
  ["search-beam", "https://github.com/kingsleycj/search-beam", "repo", "cap/extra/searchbeam-repo.png", 1800],
  ["search-beam", "https://github.com/kingsleycj/search-beam/blob/main/docs/results.png", "results", "cap/extra/searchbeam-results.png", null],
];
for (const [slug, url, page, src, w] of artifacts) {
  const file = `${page}.webp`;
  add(`${BOARD}/${slug}/${file}`, src, { w, q: 80 });
  record(slug, url, { file: `/screens/board/${slug}/${file}`, page, url, device: "desktop", scheme: null, kind: "artifact" });
}

// ---------- run ----------
let bytes = 0;
const dims = new Map();
for (const j of jobs) {
  fs.mkdirSync(path.dirname(j.out), { recursive: true });
  let img;
  if (j.stack) {
    const bufs = await Promise.all(j.stack.map((f) => sharp(f).resize({ width: j.w }).png().toBuffer()));
    const hs = await Promise.all(bufs.map(async (b) => (await sharp(b).metadata()).height));
    const total = hs.reduce((a, b) => a + b, 0);
    let y = 0;
    const comp = bufs.map((b, k) => ({ input: b, left: 0, top: (y += k ? hs[k - 1] : 0) }));
    img = sharp(await sharp({ create: { width: j.w, height: total, channels: 3, background: "#000" } }).composite(comp).png().toBuffer());
  } else {
    img = sharp(j.src, { limitInputPixels: false });
    if (j.w) img = img.resize({ width: j.w });
  }
  if (j.cropH) {
    const buf = await img.png().toBuffer();
    const m = await sharp(buf).metadata();
    img = sharp(buf).extract({ left: 0, top: 0, width: m.width, height: Math.min(j.cropH, m.height) });
  }
  const info = await img.webp({ quality: j.q, effort: 5 }).toFile(j.out);
  bytes += info.size;
  dims.set(j.out, [info.width, info.height]);
}
for (const p of Object.values(manifest.projects))
  for (const it of p.items) {
    const [w, h] = dims.get(path.join(ROOT, it.file.replace("/screens/", ""))) || [];
    it.width = w;
    it.height = h;
  }
manifest.note =
  "Captured 2026-12-18 with Playwright 1.63 (Chromium 1243). Desktop frames 1440x900 viewport at 2x, saved 1600 wide; mobile 390x844 at 2x, saved 780 wide. " +
  "frame = one viewport per scroll step from the top (index 00 is the first screen); full = the whole page; artifact = a real public page for a project with no site of its own. " +
  "pick = one of the visually strongest frames; lead clusters and the reel's live feed with these. Excluded on purpose: HarmonyKloud frames showing product UI or a named testimonial; HumStage home full page (scroll-driven, renders empty); Imago footer-only frames; HarmonyKloud pages with product UI or client names (billing, scheduling, authorization, documentation, receivables, clinicals, reporting, telehealth, partners). Alt text is not written yet.";
fs.writeFileSync(path.join(BOARD, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`files: ${jobs.length}, total ${(bytes / 1e6).toFixed(1)} MB`);
for (const [slug, p] of Object.entries(manifest.projects)) console.log(slug, p.items.length);
