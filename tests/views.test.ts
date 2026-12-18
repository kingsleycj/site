import { test } from "node:test";
import assert from "node:assert/strict";
import { reelItems } from "../lib/media.ts";
import { VIEWS, flatCards, parseView, pickView, slabPoses, slabs, slidesFor, viewOrigin, viewSearch } from "../lib/views.ts";
import { videos } from "../content/videos.ts";
import { work } from "../content/ui.ts";

const items = reelItems();
const key = (x: { slug: string; status: { kind: string; label: string } }) => `${x.slug}|${x.status.kind}|${x.status.label}`;

test("every view gets the same items, in the same order, with the same status", () => {
  const reel = items.map(key);
  assert.ok(reel.length > 0);
  assert.deepEqual(flatCards(items).map((c) => key(c.item)), reel);
  assert.deepEqual(slabs(items, false).map((s) => key(s.item)), reel);
  assert.deepEqual(slabs(items, true).map((s) => key(s.item)), reel);
});

test("?view= values are validated", () => {
  for (const v of VIEWS) assert.equal(parseView(v), v);
  for (const v of ["", "Flat", "FLAT", "grid", "list", "volumetric ", "reel?", "__proto__", "toString", null, undefined, 1, {}, ["flat"]]) {
    assert.equal(parseView(v), null, `accepted ${JSON.stringify(v)}`);
  }
});

test("the URL wins over the remembered view, and junk falls back to the reel", () => {
  assert.equal(pickView("flat", "volumetric"), "flat");
  assert.equal(pickView(null, "volumetric"), "volumetric");
  assert.equal(pickView("bogus", "flat"), "flat");
  assert.equal(pickView("bogus", "bogus"), "reel");
  assert.equal(pickView(null, null), "reel");
  assert.equal(pickView("volumetric", null, { forcedColors: true }), "flat");
  assert.equal(pickView("reel", null, { forcedColors: true }), "reel");
});

test("the reel is the default URL; the others are reflected in it", () => {
  assert.equal(viewSearch("reel"), "");
  assert.equal(viewSearch("flat"), "?view=flat");
  assert.equal(viewOrigin("volumetric", "deteck"), "/work?view=volumetric#deteck");
  assert.equal(viewOrigin("reel", "deteck"), "/work#deteck");
});

test("flat cards lead with the loop where there is one, and never come up empty", () => {
  for (const it of items) {
    const s = slidesFor(it);
    assert.ok(s.length >= 1, it.slug);
    if (videos[it.slug] && it.feed.length) assert.equal(s[0].kind, "video", it.slug);
    else assert.notEqual(s[0].kind, "video", it.slug);
    if (!it.feed.length) assert.deepEqual(s, [{ kind: "plate" }]);
  }
});

test("slabs alternate sides, turn 20–35° toward the centre, and recede", () => {
  const poses = slabPoses(12, false);
  poses.forEach((p, i) => {
    assert.equal(Math.sign(p.x), i % 2 === 0 ? -1 : 1);
    assert.equal(Math.sign(p.yaw), -Math.sign(p.x), "faces the centre line");
    const deg = Math.abs(p.yaw) * (180 / Math.PI);
    assert.ok(deg >= 20 && deg <= 35, `yaw ${deg}`);
    if (i) assert.ok(p.z < poses[i - 1].z - 1.5, "recedes");
  });
  assert.deepEqual(slabPoses(12, false), poses, "deterministic");
});

test("every view has a label and a one-line hint", () => {
  for (const v of VIEWS) {
    assert.ok(work.views[v].label.length > 0);
    assert.ok(work.views[v].hint.length > 0 && work.views[v].hint.length < 80, v);
  }
});
