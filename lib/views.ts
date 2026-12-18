/**
 * Three views of the same work: the reel, flat cards, and a volumetric set of slabs. Everything here
 * is pure and alias-free, so the tests load it under plain Node and every view shapes its list
 * through the same functions.
 */
import type { Frame } from "./frame.ts";
import type { ReelItem } from "./media.ts";

export const VIEWS = ["reel", "flat", "volumetric"] as const;
export type View = (typeof VIEWS)[number];

/** localStorage key for the remembered choice. */
export const VIEW_KEY = "work-view";

export function isView(v: unknown): v is View {
  return typeof v === "string" && (VIEWS as readonly string[]).includes(v);
}

/** A `?view=` value or a stored one, validated. Anything else is ignored. */
export function parseView(v: unknown): View | null {
  return isView(v) ? v : null;
}

/**
 * Which view to show: the URL wins, then the remembered choice, then the reel. Under forced colours
 * the volumetric set (textures and lighting the system palette can't reach) gives way to the cards.
 */
export function pickView(fromUrl: unknown, stored: unknown, opts: { forcedColors?: boolean } = {}): View {
  const v = parseView(fromUrl) ?? parseView(stored) ?? "reel";
  return opts.forcedColors && v === "volumetric" ? "flat" : v;
}

/** The query string that reflects a view: the reel is the default, so it has none. */
export function viewSearch(view: View): string {
  return view === "reel" ? "" : `?view=${view}`;
}

/** Where the board's Esc returns to for a product seen in this view. */
export function viewOrigin(view: View, slug: string): string {
  return `/work${viewSearch(view)}#${slug}`;
}

// ---------------- Flat ----------------

/** The flat cards' image sizes; also used to warm the first cards before their code arrives. */
export const FLAT_SIZES = "(min-width: 900px) 40vw, 86vw";

export type Slide =
  | { kind: "video"; video: { mp4: string; webm: string }; poster: Frame }
  | { kind: "frame"; frame: Frame }
  | { kind: "plate" };

/** A card's carousel: the loop first where there is one, then the feed frames; a plate when there are none. */
export function slidesFor(item: ReelItem): Slide[] {
  if (!item.feed.length) return [{ kind: "plate" }];
  const frames: Slide[] = item.feed.map((frame) => ({ kind: "frame", frame }));
  return item.video ? [{ kind: "video", video: item.video, poster: item.feed[0] }, ...frames] : frames;
}

export function flatCards(items: ReelItem[]) {
  return items.map((item) => ({ item, slides: slidesFor(item) }));
}

// ---------------- Volumetric ----------------

/** A slab's place in the set, in world units (a slab is 1.6 wide). Yaw in radians, toward the centre line. */
export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Bob phase, so neighbours never move together. */
  phase: number;
}

/** Deterministic jitter in 0..1, so the set looks hand-placed but never changes between visits. */
export function jitter(i: number): number {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

const DEG = Math.PI / 180;

/**
 * The set: slabs alternate left and right of a centre line, each turned 20–35° toward it, with
 * small vertical offsets and spacing that varies a little so it never reads as a grid. On narrow
 * screens they close in to a zig-zag column that climbs away from the camera.
 */
export function slabPoses(n: number, narrow: boolean): Pose[] {
  const out: Pose[] = [];
  let z = 0;
  for (let i = 0; i < n; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    if (i > 0) z -= (narrow ? 2.1 : 2.3) + (jitter(i + 1) - 0.5) * 0.5;
    const turn = narrow ? 10 + jitter(i + 11) * 6 : 20 + jitter(i + 11) * 15;
    out.push({
      x: side * (narrow ? 0.2 + jitter(i + 7) * 0.05 : 1.04 + jitter(i + 7) * 0.14),
      y: narrow ? i * 0.95 : (jitter(i + 3) - 0.5) * 0.6,
      z,
      yaw: -side * turn * DEG,
      phase: jitter(i + 23) * Math.PI * 2,
    });
  }
  return out;
}

/** What a slab's front face shows: the product's first frame (and its loop), or a typeset plate. */
export type Face = { kind: "frame"; frame: Frame; video?: { mp4: string; webm: string } } | { kind: "plate" };

export function faceFor(item: ReelItem): Face {
  return item.feed.length ? { kind: "frame", frame: item.feed[0], video: item.video } : { kind: "plate" };
}

export function slabs(items: ReelItem[], narrow: boolean) {
  const poses = slabPoses(items.length, narrow);
  return items.map((item, i) => ({ item, pose: poses[i], face: faceFor(item) }));
}
