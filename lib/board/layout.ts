/**
 * The board's world: one cluster per product, laid out like a contact sheet, clusters in reel
 * order on a grid with generous gutters. The world wraps (a torus), so panning never hits an edge.
 * Pure functions; world units are CSS pixels at zoom 1.
 */
import type { Frame } from "@/lib/frame";

export const U = 400; // a desktop frame's width at zoom 1
export const G = 12; // the thin black gutter between tiles
export const COLS = 4;
export const CLUSTER_W = COLS * U + (COLS - 1) * G;
export const CLUSTER_GAP = 360;
/** Rows sit further apart so plates can rise above their cluster when zoomed out. */
export const ROW_GAP = 760;
export const PER_ROW = 5;

export interface ClusterInput {
  slug: string;
  name: string;
  frames: Frame[];
  /** The early reel has text cards instead of images. */
  cards?: { name: string; line: string; href?: string }[];
}

export interface Tile {
  id: string;
  slug: string;
  x: number;
  y: number;
  w: number;
  h: number;
  frame: Frame;
  anchor: boolean;
  /** Index within its cluster, for the reveal ripple and tab order. */
  n: number;
}

export interface Block {
  slug: string;
  kind: "plate" | "card";
  x: number;
  y: number;
  w: number;
  h: number;
  card?: { name: string; line: string; href?: string };
}

export interface ClusterBox {
  slug: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Centre of the anchor (or the plate), where the camera lands. */
  cx: number;
  cy: number;
}

export interface World {
  tiles: Tile[];
  blocks: Block[];
  clusters: ClusterBox[];
  w: number;
  h: number;
}

const PLATE_H = 250;
const colW = (span: number) => span * U + (span - 1) * G;

function placeCluster(c: ClusterInput, ox: number, oy: number) {
  const heights = new Array(COLS).fill(0);
  const tiles: Tile[] = [];
  const blocks: Block[] = [];
  /** Puts an item `span` columns wide in the lowest run of columns; returns its top-left. */
  const put = (span: number, h: number) => {
    let best = 0;
    let bestTop = Infinity;
    for (let i = 0; i + span <= COLS; i++) {
      const top = Math.max(...heights.slice(i, i + span));
      if (top < bestTop - 0.5) {
        bestTop = top;
        best = i;
      }
    }
    for (let i = best; i < best + span; i++) heights[i] = bestTop + h + G;
    return { x: ox + best * (U + G), y: oy + bestTop };
  };

  const frames = [...c.frames];
  const anchor = frames.shift();
  let n = 0;
  if (anchor) {
    const w = colW(2);
    const h = Math.min(w * 1.1, (w * anchor.height) / anchor.width);
    const p = put(2, h);
    tiles.push({ id: `${c.slug}:${n}`, slug: c.slug, ...p, w, h, frame: anchor, anchor: true, n: n++ });
  }
  {
    const p = put(2, PLATE_H);
    blocks.push({ slug: c.slug, kind: "plate", ...p, w: colW(2), h: PLATE_H });
  }
  for (const card of c.cards ?? []) {
    const p = put(2, 210);
    blocks.push({ slug: c.slug, kind: "card", ...p, w: colW(2), h: 210, card });
  }

  const desktop = frames.filter((f) => f.device === "desktop" && f.kind !== "full" && f.kind !== "artifact");
  const mobile = frames.filter((f) => f.device === "mobile");
  const full = frames.filter((f) => f.kind === "full");
  const artifacts = frames.filter((f) => f.kind === "artifact");

  for (const f of desktop) {
    const h = (U * f.height) / f.width;
    const p = put(1, h);
    tiles.push({ id: `${c.slug}:${n}`, slug: c.slug, ...p, w: U, h, frame: f, anchor: false, n: n++ });
  }
  // Phones as strips of up to four tall tiles across two columns.
  for (let i = 0; i < mobile.length; i += 4) {
    const group = mobile.slice(i, i + 4);
    const each = (colW(2) - 3 * G) / 4;
    const h = (each * group[0].height) / group[0].width;
    const p = put(2, h);
    group.forEach((f, k) => {
      tiles.push({ id: `${c.slug}:${n}`, slug: c.slug, x: p.x + k * (each + G), y: p.y, w: each, h, frame: f, anchor: false, n: n++ });
    });
  }
  for (const f of full) {
    const h = (U * f.height) / f.width;
    const p = put(1, h);
    tiles.push({ id: `${c.slug}:${n}`, slug: c.slug, ...p, w: U, h, frame: f, anchor: false, n: n++ });
  }
  for (const f of artifacts) {
    const w = colW(2);
    const h = Math.min(w * 0.9, (w * f.height) / f.width);
    const p = put(2, h);
    tiles.push({ id: `${c.slug}:${n}`, slug: c.slug, ...p, w, h, frame: f, anchor: false, n: n++ });
  }

  const h = Math.max(...heights) - G;
  const a = tiles.find((t) => t.anchor) ?? blocks[0];
  return { tiles, blocks, h, cx: a.x + a.w / 2, cy: a.y + a.h / 2 };
}

export function layoutWorld(inputs: ClusterInput[]): World {
  const tiles: Tile[] = [];
  const blocks: Block[] = [];
  const clusters: ClusterBox[] = [];
  // Rows start one gap down, so the plate above the first row stays inside the world, and the
  // wrap from the last row back to the first is the same gap as between any two rows.
  let y = ROW_GAP;
  for (let r = 0; r < inputs.length; r += PER_ROW) {
    const row = inputs.slice(r, r + PER_ROW);
    let rowH = 0;
    row.forEach((c, i) => {
      const x = i * (CLUSTER_W + CLUSTER_GAP);
      const placed = placeCluster(c, x, y);
      tiles.push(...placed.tiles);
      blocks.push(...placed.blocks);
      clusters.push({ slug: c.slug, name: c.name, x, y, w: CLUSTER_W, h: placed.h, cx: placed.cx, cy: placed.cy });
      rowH = Math.max(rowH, placed.h);
    });
    y += rowH + ROW_GAP;
  }
  return { tiles, blocks, clusters, w: PER_ROW * (CLUSTER_W + CLUSTER_GAP), h: y - ROW_GAP };
}

/** Wraps a world delta into [-size/2, size/2): the nearest copy on the torus. */
export function wrap(d: number, size: number): number {
  return ((((d + size / 2) % size) + size) % size) - size / 2;
}

/** The cluster nearest a world point, on the torus. */
export function nearestCluster(world: World, x: number, y: number): ClusterBox {
  let best = world.clusters[0];
  let bestD = Infinity;
  for (const c of world.clusters) {
    const dx = wrap(c.x + c.w / 2 - x, world.w);
    const dy = wrap(c.y + c.h / 2 - y, world.h);
    // Inside a cluster's box counts as zero distance.
    const ix = Math.max(0, Math.abs(dx) - c.w / 2);
    const iy = Math.max(0, Math.abs(dy) - c.h / 2);
    const d = ix * ix + iy * iy;
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}
