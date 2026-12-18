/**
 * The colour reveal without WebGL: phones (the projection stays off for their battery), browsers
 * without WebGL2, reduced data and reduced motion. The colour photo sits over the poster and CSS
 * reveals it through the halftone screen inside a radial bloom from the face (`.projection-colour` in
 * app/globals.css). This module only decides when, by switching `data-colour` on the portrait's box on
 * the same cycle as the projection.
 *
 * Phones run half as slow again, start once the portrait has been in view for 2 s, and stop after two
 * cycles. Reduced data: nothing loads until someone asks (hover, focus, the control). Reduced motion:
 * no cycle; the Colour control switches between the two with a crossfade.
 * Loaded on idle; never on the critical path.
 */
import { Cycle, firstCue, keepLine } from "./reveal.ts";
import { FRAME } from "./motion.ts";

export interface PosterHandle {
  destroy(): void;
  setPinned(v: boolean): void;
}

interface Options {
  src: string;
  /** The name; hovering it brings the colour up too. */
  name: HTMLElement | null;
  /** Puts the colour layer in the page (React renders it). */
  mount: (src: string) => void;
}

const frame = () => new Promise((r) => requestAnimationFrame(r));

export function startPoster(box: HTMLElement, { src, name, mount }: Options): PosterHandle {
  const mq = (q: string) => matchMedia(q).matches;
  const reduced = mq("(prefers-reduced-motion: reduce)");
  const phone = !mq("(hover: hover) and (pointer: fine)");
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  const lean = !!nav.connection?.saveData || mq("(prefers-reduced-data: reduce)");
  const abort = new AbortController();
  const cycle = new Cycle(phone ? { pace: 1.5, cycles: 2 } : {});
  if (phone) box.style.setProperty("--pace", "1.5");

  let ready = false;
  let loading: Promise<void> | null = null;
  const load = () =>
    (loading ??= (async () => {
      const img = new Image();
      img.src = src;
      await img.decode();
      if (abort.signal.aborted) return;
      mount(src);
      // Two frames: the layer is in the page, masked shut, before anything asks it to open.
      await frame();
      await frame();
      ready = true;
      tick();
    })().catch(() => undefined));

  let pinned = false, focused = false, overBox = false, overName = false;
  let visible = true;
  let wasRunning = false;
  let last = performance.now();
  let timer = 0;

  const apply = () => {
    if (!ready) return;
    const on = reduced ? pinned : cycle.on;
    box.dataset.colour = on ? "on" : "off";
  };

  /** Advances the cycle by the time that passed while it could be seen, applies it, and schedules the next change. */
  const tick = () => {
    const now = performance.now();
    const running = ready && !reduced && visible && !document.hidden;
    if (running && wasRunning) cycle.advanceMs(now - last);
    last = now;
    wasRunning = running;
    apply();
    clearTimeout(timer);
    if (!running) return;
    const n = cycle.until();
    if (Number.isFinite(n)) timer = window.setTimeout(tick, n * FRAME + 20);
  };

  const sync = () => {
    tick();
    const held = focused || overBox || overName;
    if ((held || pinned) && !ready) void load();
    cycle.setPinned(pinned);
    cycle.setHeld(held);
    tick();
  };

  const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | null, type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
    el?.addEventListener(type, fn as EventListener);
    abort.signal.addEventListener("abort", () => el?.removeEventListener(type, fn as EventListener));
  };
  if (!reduced && !phone) {
    on(box, "pointerenter", () => ((overBox = true), sync()));
    on(box, "pointerleave", () => ((overBox = false), sync()));
    on(name, "pointerenter", () => ((overName = true), sync()));
    on(name, "pointerleave", () => ((overName = false), sync()));
  }
  if (!reduced) {
    on(box, "focusin", () => ((focused = true), sync()));
    on(box, "focusout", (e) => {
      if (box.contains(e.relatedTarget as Node | null)) return;
      focused = false;
      sync();
    });
  }

  // Below the name (stacked layout) the colour layer stays shut.
  const fit = () => box.style.setProperty("--keep", `${(keepLine(box, name) * 100).toFixed(1)}%`);
  const ro = new ResizeObserver(fit);
  ro.observe(box);
  document.fonts?.ready.then(fit);

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    tick();
  });
  io.observe(box);
  document.addEventListener("visibilitychange", tick);

  if (!lean) {
    void load();
    if (!reduced)
      firstCue(box, abort.signal, phone ? 2000 : 0)
        .then(() => {
          cycle.arm();
          tick();
        })
        .catch(() => undefined);
  }

  return {
    setPinned(v) {
      pinned = v;
      sync();
    },
    destroy() {
      abort.abort();
      clearTimeout(timer);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", tick);
    },
  };
}
