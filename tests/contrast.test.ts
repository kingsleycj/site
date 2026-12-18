import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { contrast } from "../lib/contrast.ts";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

function tokens(name: "dark" | "light"): Record<string, string> {
  const start = css.indexOf(`/* tokens:${name} */`);
  const end = css.indexOf(`/* end tokens:${name} */`);
  assert.ok(start >= 0 && end > start, `token block ${name} not found`);
  const out: Record<string, string> = {};
  for (const m of css.slice(start, end).matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})\s*;/gi)) out[m[1]] = m[2].toLowerCase();
  return out;
}

const surfaces = ["void", "satin", "carbon", "graphite"];
/** [foreground, minimum]. Body-size text needs 4.5:1 on every surface. */
const text: [string, number][] = [
  ["steel", 4.5],
  ["silver", 4.5],
  ["chrome", 4.5],
  ["ir", 4.5],
  ["uv", 4.5],
];

for (const theme of ["dark", "light"] as const) {
  const t = tokens(theme);
  test(`${theme}: every text colour passes AA on every surface`, () => {
    for (const [fg, min] of text) {
      for (const bg of surfaces) {
        const ratio = contrast(t[fg], t[bg]);
        assert.ok(ratio >= min, `${theme} ${fg} on ${bg}: ${ratio.toFixed(2)} < ${min}`);
      }
    }
  });
  test(`${theme}: text on the infrared action and inverted rows passes AA`, () => {
    assert.ok(contrast(t["on-ir"], t.ir) >= 4.5, `${theme} on-ir on ir: ${contrast(t["on-ir"], t.ir).toFixed(2)}`);
    assert.ok(contrast(t.void, t.chrome) >= 4.5, `${theme} void on chrome`);
  });
  test(`${theme}: status dots are visible (3:1) against the page`, () => {
    for (const fg of ["ir", "uv", "silver"]) assert.ok(contrast(t[fg], t.void) >= 3, `${theme} ${fg} dot`);
  });
}
