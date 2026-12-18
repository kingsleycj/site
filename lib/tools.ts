/** Normalises project stack items to canonical tool ids and builds the patch bay's cords. */
import { projectHref, projects } from "../content/projects.ts";
import { roles } from "../content/experience.ts";
import { rolePatches, toolGroups } from "../content/toolkit.ts";
import type { Tool } from "../content/types.ts";

export const allTools: (Tool & { group: string })[] = toolGroups.flatMap((g) => g.tools.map((t) => ({ ...t, group: g.id })));

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Every tool id a stack item names (one item can name two, e.g. "PostgreSQL on Supabase"). */
export function toolIdsFor(stackItem: string): string[] {
  const n = norm(stackItem);
  return allTools.filter((t) => norm(t.label) === n || (t.aliases ?? []).some((a) => norm(a) === n)).map((t) => t.id);
}

export interface Output {
  id: string;
  kind: "project" | "role";
  label: string;
  sub: string;
  href: string;
}

export const outputs: Output[] = [
  ...projects
    .filter((p) => p.stack.length > 0)
    .map((p) => ({ id: `p:${p.slug}`, kind: "project" as const, label: p.name, sub: p.sector, href: projectHref(p.slug) })),
  ...roles
    .filter((r) => rolePatches[r.id])
    .map((r) => ({ id: `r:${r.id}`, kind: "role" as const, label: r.org, sub: r.title, href: `/experience#${r.id}` })),
];

/** [toolId, outputId] pairs, deduplicated. */
export function cords(): [string, string][] {
  const set = new Set<string>();
  for (const p of projects) for (const item of p.stack) for (const id of toolIdsFor(item)) set.add(`${id}|p:${p.slug}`);
  for (const [roleId, ids] of Object.entries(rolePatches)) for (const id of ids) set.add(`${id}|r:${roleId}`);
  return [...set].map((s) => s.split("|") as [string, string]);
}
