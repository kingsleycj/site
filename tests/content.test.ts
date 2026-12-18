import { test } from "node:test";
import assert from "node:assert/strict";
import { openSource, projectHref, projects, reelProjects } from "../content/projects.ts";
import { brief } from "../content/brief.ts";
import { roles, chain, credits } from "../content/experience.ts";
import { site } from "../content/site.ts";
import { about } from "../content/about.ts";
import { now } from "../content/now.ts";
import { toolGroups, toolkitCopy } from "../content/toolkit.ts";
import { nav, ui, home, work, board, story, contact, notFound } from "../content/ui.ts";
import { mail } from "../content/mail.ts";

/** Every string the site can show, except screenshot alt text (which describes other people's pages). */
function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}
const copy = strings({ projects, roles, chain, credits, site, about, now, toolGroups, toolkitCopy, nav, ui, home, work, board, story, contact, notFound, brief, mail });
const all = copy.join("\n");
const lower = all.toLowerCase();

test("real job titles stay exactly as they are", () => {
  const titles = roles.map((r) => `${r.title} @ ${r.org} @ ${r.period}`);
  assert.deepEqual(titles, [
    "Backend Developer @ TekAIDA Consulting @ 04/2026 — Present",
    "Co-founder @ HumStage @ 02/2026 — Present",
    "Backend Developer @ HarmonyKloud @ 06/2025 — Present",
    "Web3 Developer @ Genesys Tech Hub @ 12/2024 — 12/2025",
    "Backend Engineer @ Genesys Tech Hub @ 03/2022 — 07/2023",
  ]);
});

test("cues are numbered by start date", () => {
  const byStart = [...roles].sort((a, b) => a.start.localeCompare(b.start));
  byStart.forEach((r, i) => assert.equal(r.cue, `Q${i + 1}`, r.id));
});

test("HumStage leads, and links to humstage.app", () => {
  assert.equal(projects[0].slug, "humstage");
  assert.ok(projects[0].links.some((l) => l.href === "https://humstage.app"));
  assert.equal(site.humstage.href, "https://humstage.app");
  assert.equal(roles.find((r) => r.org === "HumStage")?.orgHref, "https://humstage.app");
});

test("no former product name, no client or individual names, no audit logging or EVV, no CGPA", () => {
  for (const phrase of ["Twinkle", "Latisha", "audit log", "Electronic Visit Verification", "EVV", "CGPA"]) {
    assert.ok(!all.includes(phrase), `found "${phrase}"`);
  }
});

test("the HarmonyKloud website claim stays general", () => {
  const hk = projects.find((p) => p.slug === "harmonykloud-website");
  assert.ok(hk);
  assert.equal(hk.stack.length, 0);
  assert.ok(hk.story.built.join(" ").includes("I revamped the HarmonyKloud website"));
  assert.ok(hk.links.some((l) => l.href === "https://harmonykloud.com"));
});

test("no buzzwords, no 'I'm a…' openers, no exclamation marks", () => {
  const banned = [
    "passionate",
    "cutting-edge",
    "cutting edge",
    "ninja",
    "rockstar",
    "guru",
    "synerg",
    "leverage",
    "innovative",
    "seamless",
    "robust",
    "world-class",
    "game-changer",
    "game changer",
  ];
  for (const w of banned) assert.ok(!lower.includes(w), `found "${w}"`);
  for (const s of copy) {
    assert.ok(!/^i[’']m an? /i.test(s), `"I'm a" opener: ${s}`);
    assert.ok(!s.includes("!"), `exclamation mark: ${s}`);
  }
});

test("the backend-only framing stays retired", () => {
  // The owner, 2026-12-18: he builds whole products, not only what nobody sees.
  const retired = ["you never see", "out of sight", "ai plumbing", "only backend engineer", "sole backend engineer"];
  const hay = all.toLowerCase();
  for (const line of retired) assert.ok(!hay.includes(line), `retired framing found: "${line}"`);
});

test("v1 copy stays gone", () => {
  const v1 = [
    "Hey, I'm Kingsley",
    "I build backends & whole websites that hold up",
    "that hold up",
    "Still mostly curious",
    "Curious by default",
    "Quick on unfamiliar ground",
    "Allergic to hand-waving",
    "Not a straight line",
    "What I reach for",
    "On my desk this month",
    "Close to the users",
    "Start with the work I'd be quizzed on",
    "the bit I haven't figured out yet",
    "I'd rather ship something I can explain",
    "Open to what's next",
    "Let's talk",
    "Take my résumé",
    "The pitch",
    "The proof",
    "Worked at (2022",
    "Five hundred phones, one room, no login",
    "Strangers, real money, and no reason to trust each other",
    "Four AI providers, one interface, zero refactors",
    "A whole website, from the copy to the DNS",
    "A study buddy that lives in Telegram and remembers you",
    "A central bank's rulebook, expressed in Solidity",
    "If it's ambiguous, it's my fault",
    "Sometimes it does, which was the interesting part",
    "the box it runs on",
  ];
  const norm = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'");
  const hay = norm(all);
  for (const line of v1) assert.ok(!hay.includes(norm(line)), `v1 line found: "${line}"`);
});

test("every project has an honest status, a note and somewhere to go", () => {
  const kinds = new Set(["live", "beta", "devnet", "testnet", "building", "shipped"]);
  for (const p of projects) {
    assert.ok(kinds.has(p.status.kind), `${p.slug}: kind`);
    assert.ok(p.status.label.length > 0, `${p.slug}: label`);
    assert.ok(p.status.note.length > 20, `${p.slug}: note`);
    const hasLink = p.links.length > 0 || (p.early ?? []).some((e) => e.href);
    // A project that isn't deployed has nowhere to go yet; its note has to say so.
    const unreleased = p.status.kind === "building" && /not deployed/i.test(p.status.note);
    assert.ok(hasLink || unreleased, `${p.slug}: link`);
    if (!p.early) {
      const s = p.story;
      assert.ok(s.problem.length && s.hardPart.length && s.built.length && s.standing.length, `${p.slug}: story`);
    }
  }
});

test("project slugs are unique and url-safe", () => {
  const slugs = projects.map((p) => p.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const s of slugs) assert.match(s, /^[a-z0-9-]+$/);
});

test("DojoPay stays retired", () => {
  assert.ok(!projects.some((p) => p.slug === "dojopay"));
  assert.ok(!all.includes("DojoPay"));
});

test("traction numbers come only from the record", () => {
  // Any number attached to people, tests, questions, latency, scores or years must be one of these.
  const allowed = new Set(["500 users", "500 people", "500-person", "633 tests", "255 ms", "95/100", "100/100", "300 questions", "50 students", "4 years"]);
  const pattern = /(\d[\d,.]*)\s*\+?\s*(users|people|students|tests|questions|ms\b|years|-person|\/100)/gi;
  for (const s of copy) {
    for (const m of s.matchAll(pattern)) {
      const key = `${m[1].replace(/,/g, "")}${m[2].startsWith("-") || m[2].startsWith("/") ? "" : " "}${m[2].toLowerCase()}`;
      assert.ok(allowed.has(key), `unsourced number "${m[0]}" in: ${s}`);
    }
    assert.ok(!/\d\s*%/.test(s), `percentage in: ${s}`);
  }
});

test("the 255 ms claim keeps its nuance: a load test against a production build", () => {
  for (const s of copy.filter((x) => x.includes("255"))) {
    assert.ok(/load test|simulated/i.test(s), `255 ms without its nuance: ${s}`);
  }
});

test("education never shows a grade point average", () => {
  assert.equal(credits.education.grade, "Second Class (Upper)");
});

test("HumStage's desktop status reflects 0.2.0 and unsigned installers, not 'macOS coming'", () => {
  const hs = JSON.stringify(projects[0]);
  assert.ok(hs.includes("0.2.0"));
  assert.ok(/aren’t signed|unsigned/.test(hs));
  assert.ok(!/macOS (is )?coming/i.test(hs));
  assert.ok(!/in beta/i.test(projects[0].status.label));
});

test("open-source projects sit apart from the reel and link to their section", () => {
  assert.deepEqual(openSource.map((p) => p.slug).sort(), ["gngn-token", "search-beam", "simbi-ai-bot"]);
  assert.ok(reelProjects.every((p) => p.section !== "open-source"));
  assert.equal(reelProjects[0].slug, "humstage");
  assert.equal(projectHref("search-beam"), "/work#search-beam");
  assert.equal(projectHref("deteck"), "/work/deteck");
});
