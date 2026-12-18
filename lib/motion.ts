/**
 * Time is counted in frames at 25 fps (1f = 40 ms), the way a broadcast is.
 * The same numbers are mirrored as CSS custom properties in app/globals.css.
 */
export const FPS = 25;
export const FRAME = 1000 / FPS;

export const f = (frames: number) => frames * FRAME;

export const DUR = {
  micro: f(4), // 160ms
  ui: f(8), // 320ms
  panel: f(12), // 480ms
  take: f(16), // 640ms
  camera: f(24), // 960ms
  max: f(36), // 1440ms, preloader only
} as const;

export const STAGGER = f(1);

/** Cubic-bezier control points. */
export const EASE = {
  /** Camera and page moves. */
  dolly: [0.65, 0, 0.35, 1] as const,
  /** Arrivals. */
  settle: [0.16, 1, 0.3, 1] as const,
};

export const EASE_CSS = {
  dolly: "cubic-bezier(.65,0,.35,1)",
  settle: "cubic-bezier(.16,1,.3,1)",
  cut: "steps(1, end)",
} as const;

export function bezier(p1x: number, p1y: number, p2x: number, p2y: number) {
  // Newton–Raphson on x, then sample y. Good enough for UI timing.
  const cx = 3 * p1x, bx = 3 * (p2x - p1x) - cx, ax = 1 - cx - bx;
  const cy = 3 * p1y, by = 3 * (p2y - p1y) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= (sx(t) - x) / d;
    }
    return sy(Math.min(1, Math.max(0, t)));
  };
}

export const dolly = bezier(...EASE.dolly);
export const settle = bezier(...EASE.settle);

/** Frame-rate-independent smoothing: the fraction to move this frame for a per-60fps-frame factor. */
export function damp(perFrame: number, dtMs: number) {
  return 1 - Math.pow(1 - perFrame, (dtMs / 1000) * 60);
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function finePointer(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}
