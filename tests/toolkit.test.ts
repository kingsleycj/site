import { test } from "node:test";
import assert from "node:assert/strict";
import { projects } from "../content/projects.ts";
import { roles } from "../content/experience.ts";
import { rolePatches } from "../content/toolkit.ts";
import { allTools, cords, outputs, toolIdsFor } from "../lib/tools.ts";

test("every project stack item maps to a canonical tool id", () => {
  for (const p of projects) {
    for (const item of p.stack) assert.ok(toolIdsFor(item).length > 0, `${p.slug}: "${item}" has no tool id`);
  }
});

test("tool ids are unique and every label resolves to itself", () => {
  const ids = allTools.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const t of allTools) assert.ok(toolIdsFor(t.label).includes(t.id), t.label);
});

test("role patches point at real roles and real tools", () => {
  const toolIds = new Set(allTools.map((t) => t.id));
  for (const [roleId, ids] of Object.entries(rolePatches)) {
    assert.ok(roles.some((r) => r.id === roleId), `unknown role ${roleId}`);
    for (const id of ids) assert.ok(toolIds.has(id), `unknown tool ${id}`);
  }
});

test("every cord joins a real tool to a real output", () => {
  const toolIds = new Set(allTools.map((t) => t.id));
  const outIds = new Set(outputs.map((o) => o.id));
  const list = cords();
  assert.ok(list.length > 50);
  for (const [t, o] of list) {
    assert.ok(toolIds.has(t), t);
    assert.ok(outIds.has(o), o);
  }
});

test("PostgreSQL variants normalise to one id", () => {
  assert.ok(toolIdsFor("PostgreSQL on Supabase").includes("postgresql"));
  assert.ok(toolIdsFor("PostgreSQL 18").includes("postgresql"));
  assert.ok(toolIdsFor("PostgreSQL").includes("postgresql"));
});
