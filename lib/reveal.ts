/**
 * The portrait's colour cycle, shared by the WebGL projection and the poster fallback:
 *
 *   wait → revealing → colour → returning → rest → revealing → …
 *
 * Two channels move on their own clocks, so a reversal halfway never jumps:
 *  - melt: the dots grow and close into continuous tone (0 dots, 1 photograph)
 *  - chroma: the colour bloom from the eyes outward (0 grey, 1 colour)
 * On the way up the melt leads and the bloom follows; on the way down the colour drains first and the
 * photograph breaks back into dots after it, so the face is the last thing to lose its colour.
 *
 * Time is counted in frames at 25 fps and only passes while someone can see the portrait: the drivers
 * stop calling `advance` when it's off screen or the tab is hidden, and the cycle resumes where it was.
 * Loaded lazily with the projection; nothing here is on the critical path.
 */
import { FRAME, dolly } from "./motion.ts";

/** Frames. The reveal ends about 60f in, the return about 72f in. */
export const REVEAL = { melt: 40, chroma: 50, chromaFrom: 0.25 } as const;
export const RETURN = { chroma: 44, melt: 43, meltBelow: 0.35 } as const;
/** Colour holds for 7 s, black and white rests for 12 s, and after a hover ends colour stays 2 s. */
export const HOLD = 175;
export const REST = 300;
export const LINGER = 50;
/**
 * The colour separations land over the first stretch of the visible bloom: colour first shows at the
 * eyes about a quarter of the way through the chroma channel (the front starts just short of the face).
 */
export const REG_FROM = 0.25;
export const REG_SPAN = 0.25;
/** The first reveal waits this long after the preloader has gone, then for an idle moment. */
export const FIRST_AFTER = 2500;

export type Phase = "wait" | "rest" | "revealing" | "colour" | "returning" | "done";

export interface CycleOptions {
  /** Multiplies every duration (phones run slower). */
  pace?: number;
  /** Stop in black and white after this many full cycles. */
  cycles?: number;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

export class Cycle {
  phase: Phase = "wait";
  /** Linear progress of each channel, 0..1. */
  melt = 0;
  chroma = 0;
  /** Completed cycles. */
  count = 0;
  private t = 0;
  private hold: number = HOLD;
  private held = false;
  private pinned = false;
  private fresh = false;
  private readonly pace: number;
  private readonly max: number;

  constructor(opts: CycleOptions = {}) {
    this.pace = opts.pace ?? 1;
    this.max = opts.cycles ?? Infinity;
  }

  /** The first cue: the page is idle and the name has arrived. */
  arm() {
    if (this.phase === "wait") this.go("revealing");
  }

  /** Pointer or focus on the portrait or the name: colour comes up at once and stays. */
  setHeld(v: boolean) {
    if (v === this.held) return;
    this.held = v;
    this.sync();
  }

  /** The Colour control. Holds colour until it's released. */
  setPinned(v: boolean) {
    if (v === this.pinned) return;
    this.pinned = v;
    this.sync();
  }

  /** Whether colour is wanted right now (the CSS fallback switches on this). */
  get on() {
    return this.phase === "revealing" || this.phase === "colour";
  }

  /** Eased values for the renderer: `dolly` on the global progress of each channel. */
  get uMelt() {
    return dolly(this.melt);
  }
  get uChroma() {
    return dolly(this.chroma);
  }
  /** Registration offset as a share of its maximum: 1 while the separations are apart, 0 once landed. */
  get reg() {
    return this.phase === "revealing" && this.fresh ? 1 - dolly(clamp((this.chroma - REG_FROM) / REG_SPAN)) : 0;
  }

  /** Advances by `frames` (25 fps). Returns true while something is moving. */
  advance(frames: number): boolean {
    if (frames <= 0) return this.moving;
    const p = this.pace;
    switch (this.phase) {
      case "revealing": {
        this.melt = clamp(this.melt + frames / (REVEAL.melt * p));
        if (this.melt >= REVEAL.chromaFrom) this.chroma = clamp(this.chroma + frames / (REVEAL.chroma * p));
        if (this.melt >= 1 && this.chroma >= 1) this.go("colour");
        break;
      }
      case "returning": {
        this.chroma = clamp(this.chroma - frames / (RETURN.chroma * p));
        if (this.chroma <= RETURN.meltBelow) this.melt = clamp(this.melt - frames / (RETURN.melt * p));
        if (this.melt <= 0 && this.chroma <= 0) {
          this.count += 1;
          this.go(this.count >= this.max ? "done" : "rest");
        }
        break;
      }
      case "colour": {
        if (this.wanted) break;
        this.t += frames;
        if (this.t >= this.hold * p) this.go("returning");
        break;
      }
      case "rest": {
        this.t += frames;
        if (this.t >= REST * p) this.go("revealing");
        break;
      }
    }
    return this.moving;
  }

  /** Frames until the next phase change on its own (Infinity when it's waiting on someone). */
  until(): number {
    const p = this.pace;
    switch (this.phase) {
      case "revealing": {
        const melt = (1 - this.melt) * REVEAL.melt * p;
        const start = Math.max(0, (REVEAL.chromaFrom - this.melt) * REVEAL.melt * p);
        return Math.max(melt, start + (1 - this.chroma) * REVEAL.chroma * p);
      }
      case "returning": {
        const chroma = this.chroma * RETURN.chroma * p;
        const start = Math.max(0, (this.chroma - RETURN.meltBelow) * RETURN.chroma * p);
        return Math.max(chroma, start + this.melt * RETURN.melt * p);
      }
      case "colour":
        return this.wanted ? Infinity : Math.max(0, this.hold * p - this.t);
      case "rest":
        return Math.max(0, REST * p - this.t);
      default:
        return Infinity;
    }
  }

  /** Advances by real milliseconds. */
  advanceMs(ms: number) {
    return this.advance(ms / FRAME);
  }

  private get wanted() {
    return this.held || this.pinned;
  }

  private get moving() {
    return this.phase === "revealing" || this.phase === "returning";
  }

  private sync() {
    if (this.wanted) {
      if (!this.on) this.go("revealing");
      return;
    }
    // Let go: colour stays a moment longer, then the cycle carries on.
    this.hold = LINGER;
    if (this.phase === "colour") this.t = 0;
  }

  private go(phase: Phase) {
    if (phase === "revealing") {
      // Registration only on a reveal from black and white, never on one that turns back halfway.
      this.fresh = this.chroma === 0;
      this.hold = HOLD;
    }
    this.phase = phase;
    this.t = 0;
  }
}

/**
 * Where the name starts to cover the portrait from in front, as a share of the portrait's height, or 2
 * when it doesn't. That happens in the stacked layout (phones, portrait tablets), where the name sits
 * over the shirt. Below this line the portrait stays a projection, so the name is never set on the
 * black shirt (unreadable with the house lights up). In landscape the name sits behind the portrait.
 */
export function keepLine(box: Element, name: Element | null): number {
  if (!name || matchMedia("(orientation: landscape) and (min-width: 768px)").matches) return 2;
  const b = box.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(name.firstElementChild ?? name);
  const top = range.getBoundingClientRect().top;
  if (!b.height || top >= b.bottom) return 2;
  return Math.max(0, (top - b.top) / b.height);
}

/**
 * Resolves when the first reveal may start: the preloader has gone, at least 2.5 s have passed since,
 * the portrait has been in view for `inView` ms (phones), and the browser is idle.
 */
export function firstCue(el: Element, signal: AbortSignal, inView = 0): Promise<void> {
  const html = document.documentElement;
  const preloaderGone = new Promise<void>((resolve) => {
    if (!html.hasAttribute("data-preload")) return resolve();
    const mo = new MutationObserver(() => {
      if (html.hasAttribute("data-preload")) return;
      mo.disconnect();
      resolve();
    });
    mo.observe(html, { attributes: true, attributeFilter: ["data-preload"] });
    signal.addEventListener("abort", () => mo.disconnect());
  });
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const seen = () =>
    new Promise<void>((resolve) => {
      if (inView <= 0) return resolve();
      let timer = 0;
      const io = new IntersectionObserver(
        ([e]) => {
          clearTimeout(timer);
          if (e.isIntersecting)
            timer = window.setTimeout(() => {
              io.disconnect();
              resolve();
            }, inView);
        },
        { threshold: 0.35 },
      );
      io.observe(el);
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        io.disconnect();
      });
    });
  const idle = () =>
    new Promise<void>((resolve) => {
      const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
      if (w.requestIdleCallback) w.requestIdleCallback(() => resolve(), { timeout: 2000 });
      else setTimeout(resolve, 200);
    });
  return preloaderGone
    .then(() => wait(FIRST_AFTER))
    .then(seen)
    .then(idle)
    .then(() => {
      if (signal.aborted) throw new DOMException("aborted", "AbortError");
    });
}
