import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { screens, clusters, unused, screenPath } from "../content/screens.ts";
import { projects } from "../content/projects.ts";
import { videos } from "../content/videos.ts";

const root = new URL("../public", import.meta.url).pathname;
const manifest = JSON.parse(readFileSync(new URL("../public/screens/board/manifest.json", import.meta.url), "utf8"));

/** Reads width and height from a WebP header (VP8, VP8L or VP8X). */
function webpSize(path: string): [number, number] {
  const b = readFileSync(path);
  assert.equal(b.toString("ascii", 0, 4), "RIFF");
  const chunk = b.toString("ascii", 12, 16);
  if (chunk === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (chunk === "VP8L") {
    const bits = b.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

const allScreens = Object.values(screens).flat();

test("every screen exists on disk with the dimensions on record and a real alt", () => {
  for (const s of allScreens) {
    const path = root + s.file;
    assert.ok(existsSync(path), `missing ${s.file}`);
    assert.deepEqual(webpSize(path), [s.width, s.height], `size of ${s.file}`);
    assert.ok(s.alt.trim().length >= 40, `alt too thin for ${s.file}`);
    assert.ok(!/^(image|screenshot) of/i.test(s.alt), `alt starts with filler: ${s.file}`);
  }
});

test("content matches the manifest one to one", () => {
  const files = Object.values(manifest.projects).flatMap((p) => (p as { items: { file: string }[] }).items.map((i) => i.file));
  assert.deepEqual(new Set(allScreens.map((s) => s.file)), new Set(files));
});

test("every screen is on the board or deliberately listed as unused", () => {
  const onBoard = new Set(Object.entries(clusters).flatMap(([slug, names]) => names.map((n) => screenPath(slug, n))));
  for (const s of allScreens) {
    const listed = onBoard.has(s.file) || s.file in unused;
    assert.ok(listed, `${s.file} is neither on the board nor listed as unused`);
    assert.ok(!(onBoard.has(s.file) && s.file in unused), `${s.file} is both`);
  }
});

test("clusters reference real screens and each one leads with a strong anchor", () => {
  for (const [slug, names] of Object.entries(clusters)) {
    assert.ok(projects.some((p) => p.slug === slug), `cluster for unknown project ${slug}`);
    assert.ok(names.length > 0, `${slug} is empty`);
    assert.ok(names.length <= 32, `${slug} has ${names.length} tiles`);
    for (const n of names) assert.ok(allScreens.some((s) => s.file === screenPath(slug, n)), `${slug}/${n} unknown`);
    const anchor = allScreens.find((s) => s.file === screenPath(slug, names[0]));
    assert.ok(anchor?.pick, `${slug}'s anchor ${names[0]} isn't a pick`);
  }
});

test("HarmonyKloud: only the public marketing site, nothing outside the manifest", () => {
  const hk = screens["harmonykloud-website"];
  for (const s of hk) {
    assert.ok(s.url.startsWith("https://harmonykloud.com"), s.file);
    assert.ok(!/billing|scheduling|authori[sz]ation|documentation|receivables|clinicals|reporting|telehealth|partners/i.test(s.page), `${s.file}: excluded page`);
  }
});

test("install counts and the headless-browser banner stay off the board", () => {
  assert.ok("/screens/board/search-beam/extensions-gnome.webp" in unused);
});

test("every video loop exists in both formats, under 1.5 MB, and HarmonyKloud has none", () => {
  for (const [slug, v] of Object.entries(videos)) {
    assert.ok(projects.some((p) => p.slug === slug), slug);
    for (const f of [v.mp4, v.webm]) {
      assert.ok(existsSync(root + f), `missing ${f}`);
      assert.ok(statSync(root + f).size < 1.5 * 1024 * 1024, `${f} is over 1.5 MB`);
    }
  }
  assert.ok(!("harmonykloud-website" in videos));
});
