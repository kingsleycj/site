/**
 * The take: when a reel card opens the board, the card's rectangle and image are handed over so the
 * board's anchor tile can grow out of it (FLIP). Module state survives client navigation.
 * Also remembers where Esc should return to: the reel, on the same product.
 */
export interface Take {
  slug: string;
  rect: { x: number; y: number; width: number; height: number };
  src?: string;
  at: number;
}

let pending: Take | null = null;
let origin = "/work";

export function setTake(t: Take, from: string) {
  pending = t;
  origin = from;
  try {
    sessionStorage.setItem("board-origin", from);
  } catch {}
}

/** The take, if it happened in the last second and is for this slug. */
export function consumeTake(slug: string): Take | null {
  const t = pending;
  pending = null;
  return t && t.slug === slug && performance.now() - t.at < 1200 ? t : null;
}

export function boardOrigin(): string {
  try {
    return sessionStorage.getItem("board-origin") ?? origin;
  } catch {
    return origin;
  }
}
