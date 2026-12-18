import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, statSync } from "node:fs";
import { nav } from "../content/ui.ts";
import { projects } from "../content/projects.ts";
import { clusters } from "../content/screens.ts";

const app = new URL("../app/", import.meta.url).pathname;

test("every nav entry has a page", () => {
  for (const item of nav) {
    const dir = item.href === "/" ? app : app + item.href.slice(1) + "/";
    assert.ok(existsSync(dir + "page.tsx"), `no page for ${item.href}`);
  }
});

test("every top-level page is in the nav", () => {
  const hrefs = new Set<string>(nav.map((n) => n.href));
  for (const name of readdirSync(app)) {
    const dir = app + name;
    if (!statSync(dir).isDirectory() || name.startsWith("(") || name.startsWith("_")) continue;
    if (existsSync(dir + "/page.tsx")) assert.ok(hrefs.has("/" + name), `/${name} is not in the nav`);
  }
});

test("nav labels are plain words; metaphors are titles", () => {
  for (const item of nav) {
    assert.match(item.label, /^[A-Z][a-z]+$/, item.label);
    assert.match(item.cue, /^Q\d$/);
  }
});

test("the case-study route exists and every project with screens has a cluster", () => {
  assert.ok(existsSync(app + "work/[slug]/page.tsx"));
  for (const p of projects) if (p.slug !== "early-reel") assert.ok(clusters[p.slug], `${p.slug} has no cluster`);
});
