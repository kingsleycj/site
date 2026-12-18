import { test } from "node:test";
import assert from "node:assert/strict";
import { Cycle, HOLD, LINGER, REG_FROM, REG_SPAN, REST, RETURN, REVEAL } from "../lib/reveal.ts";

/** Steps one frame at a time until `done`, returning the frames it took. */
function run(c: Cycle, done: (c: Cycle) => boolean, limit = 2000) {
  let n = 0;
  while (!done(c) && n < limit) {
    c.advance(1);
    n++;
  }
  return n;
}

test("the reveal takes about 60 frames, the hold about 7 s, the return about 72 frames, the rest 12 s", () => {
  const c = new Cycle();
  run(c, () => false, 50);
  assert.equal(c.phase, "wait", "nothing moves before the first cue");
  c.arm();
  const up = run(c, (x) => x.phase === "colour");
  assert.ok(up >= 58 && up <= 62, `reveal ${up}f`);
  const hold = run(c, (x) => x.phase === "returning");
  assert.ok(Math.abs(hold - HOLD) <= 1, `hold ${hold}f`);
  const down = run(c, (x) => x.phase === "rest");
  assert.ok(down >= 70 && down <= 74, `return ${down}f`);
  const rest = run(c, (x) => x.phase === "revealing");
  assert.ok(Math.abs(rest - REST) <= 1, `rest ${rest}f`);
});

test("the melt leads on the way up; the colour drains first on the way down", () => {
  const c = new Cycle();
  c.arm();
  run(c, (x) => x.chroma > 0);
  assert.ok(c.melt >= REVEAL.chromaFrom, `colour began at melt ${c.melt.toFixed(2)}`);
  run(c, (x) => x.phase === "returning");
  run(c, (x) => x.melt < 1);
  assert.ok(c.chroma <= RETURN.meltBelow, `dots returned at chroma ${c.chroma.toFixed(2)}`);
});

test("until() predicts each phase change", () => {
  const c = new Cycle();
  c.arm();
  for (const next of ["colour", "returning", "rest", "revealing"]) {
    const predicted = Math.ceil(c.until());
    const actual = run(c, (x) => x.phase === next);
    assert.ok(Math.abs(predicted - actual) <= 1, `${next}: predicted ${predicted}, took ${actual}`);
  }
});

test("hover halfway through the return turns back without a jump, and holds", () => {
  const c = new Cycle();
  c.arm();
  run(c, (x) => x.phase === "returning");
  run(c, (x) => x.chroma < 0.5);
  const before = { melt: c.melt, chroma: c.chroma };
  c.setHeld(true);
  assert.equal(c.phase, "revealing");
  assert.equal(c.reg, 0, "no registration on a reveal that turns back");
  c.advance(1);
  assert.ok(Math.abs(c.chroma - before.chroma) < 0.05 && Math.abs(c.melt - before.melt) < 0.05, "continuous");
  run(c, (x) => x.phase === "colour");
  run(c, () => false, HOLD * 3);
  assert.equal(c.phase, "colour", "held colour doesn't time out");
  c.setHeld(false);
  const linger = run(c, (x) => x.phase === "returning");
  assert.ok(Math.abs(linger - LINGER) <= 1, `linger ${linger}f`);
});

test("hover at rest starts the reveal at once; the control pins colour", () => {
  const c = new Cycle();
  c.setHeld(true);
  assert.equal(c.phase, "revealing", "even before the first cue");
  c.setHeld(false);
  c.setPinned(true);
  run(c, (x) => x.phase === "colour");
  run(c, () => false, HOLD * 2);
  assert.equal(c.phase, "colour");
  c.setPinned(false);
  run(c, (x) => x.phase === "rest");
  assert.equal(c.phase, "rest");
});

test("registration stays apart until colour shows, then lands early in the bloom", () => {
  const c = new Cycle();
  c.arm();
  run(c, (x) => x.chroma >= REG_FROM);
  assert.ok(c.reg > 0.99, `reg ${c.reg}`);
  run(c, (x) => x.chroma >= REG_FROM + REG_SPAN);
  assert.ok(c.reg < 0.01, `reg ${c.reg}`);
  assert.ok(REG_FROM + REG_SPAN <= 0.5, "lands within the first half of the bloom");
});

test("phones: half as slow again, and they stop after two cycles", () => {
  const c = new Cycle({ pace: 1.5, cycles: 2 });
  c.arm();
  const up = run(c, (x) => x.phase === "colour");
  assert.ok(up >= 87 && up <= 93, `reveal ${up}f`);
  run(c, (x) => x.phase === "done", 5000);
  assert.equal(c.phase, "done");
  assert.equal(c.count, 2);
  run(c, () => false, 2000);
  assert.equal(c.phase, "done");
  assert.equal(c.melt + c.chroma, 0, "ends in black and white");
});
