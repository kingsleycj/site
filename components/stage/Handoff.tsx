"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { BAYER, PROJECTION } from "@/lib/bayer";
import { cssVar } from "@/lib/gl";
import { depthOn } from "@/lib/theme";

/** Same conditions as the 3D reel (Reel.tsx): a fine pointer, room, and motion. */
const Q3D = "(hover: hover) and (pointer: fine) and (min-width: 768px) and (prefers-reduced-motion: no-preference)";
const LANDSCAPE = "(orientation: landscape) and (min-width: 768px)";
/** Matches Reel.tsx: the reel's intro stretch on the home page, as a share of the viewport. */
const INTRO = 0.35;
/** How many of the portrait's dots make the journey. */
const COUNT = 2600;

const noop = () => () => {};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const settle = (x: number) => (1 - Math.pow(2, -10 * clamp01(x))) / (1 - Math.pow(2, -10));

/**
 * The hand-off from the stage to the reel (3D prototype). As the stage scrolls away it writes
 * --hs (0..1) on the hero, which the CSS uses to dolly the portrait back and up. On desktops a
 * layer of the portrait's own dots then lifts off it, loosens, and gathers into the first reel
 * monitor as it flies in, so the stage visibly hands you to the work. Everything is a function of
 * the scroll position, so it plays backwards just as cleanly. Decorative and hidden from assistive
 * tech; off under reduced motion; phones get the dolly only.
 */
export function Handoff() {
  const on = useSyncExternalStore(noop, depthOn, () => false);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!on || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hero = document.querySelector<HTMLElement>("main .hero");
    const box = hero?.querySelector<HTMLElement>(".hero-portrait");
    const reel = document.querySelector<HTMLElement>("main #reel");
    const cv = canvas.current;
    if (!hero || !box || !reel || !cv) return;
    const ctx = cv.getContext("2d");
    let destroyed = false;

    // The dots: the cells the poster lights (same Bayer test), sampled down to COUNT.
    // Per dot: u, v, depth, and two random numbers.
    let dots: Float32Array | null = null;
    const particles = () => matchMedia(Q3D).matches && matchMedia(LANDSCAPE).matches;
    const load = async () => {
      try {
        const res = await fetch("/images/projection/cells.png");
        const bmp = await createImageBitmap(await res.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
        const c = document.createElement("canvas");
        c.width = bmp.width;
        c.height = bmp.height;
        const x = c.getContext("2d", { willReadFrequently: true });
        if (!x) return;
        x.drawImage(bmp, 0, 0);
        const { data } = x.getImageData(0, 0, c.width, c.height);
        const lit: number[] = [];
        for (let j = 0; j < PROJECTION.cellsY; j++)
          for (let i = 0; i < PROJECTION.cellsX; i++) {
            const k = (j * PROJECTION.cellsX + i) * 4;
            if (data[k + 3] > 127 && data[k] / 255 > (BAYER[(j % 8) * 8 + (i % 8)] + 0.5) / 64) lit.push(i, j, data[k + 1] / 255);
          }
        const n = lit.length / 3;
        const step = Math.max(1, n / COUNT);
        const out: number[] = [];
        let seed = 1;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
        for (let f = 0; f < n; f += step) {
          const i = Math.floor(f) * 3;
          out.push((lit[i] + 0.5) / PROJECTION.cellsX, (lit[i + 1] + 0.5) / PROJECTION.cellsY, lit[i + 2], rnd(), rnd());
        }
        if (!destroyed) dots = Float32Array.from(out);
        schedule();
      } catch {
        dots = null;
      }
    };
    void load();

    // Geometry, measured without transforms (offsets), refreshed on resize.
    let geo = { heroTop: 0, heroLeft: 0, heroH: 1, bx: 0, by: 0, bw: 1, bh: 1, reelTop: 0, rw: 1, rl: 0 };
    const measure = () => {
      const hr = hero.getBoundingClientRect();
      const heroTop = hr.top + window.scrollY;
      const r = reel.getBoundingClientRect();
      geo = {
        heroTop,
        heroLeft: hr.left,
        heroH: Math.max(1, hero.offsetHeight),
        bx: box.offsetLeft,
        by: box.offsetTop,
        bw: box.offsetWidth,
        bh: box.offsetHeight,
        reelTop: r.top + window.scrollY,
        rw: reel.clientWidth,
        rl: r.left,
      };
      const k = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(window.innerWidth * k);
      cv.height = Math.round(window.innerHeight * k);
      ctx?.setTransform(k, 0, 0, k, 0, 0);
    };

    let raf = 0;
    let shown = false;
    let color = cssVar("--silver");
    // Read in the scroll listener, never in the frame: reading scroll position after another
    // frame callback has written a style would force a synchronous layout.
    let y = window.scrollY;
    let wide = particles();
    const frame = () => {
      raf = 0;
      const { heroTop, heroH } = geo;
      const hs = clamp01((y - heroTop) / heroH);
      hero.style.setProperty("--hs", hs.toFixed(4));
      if (!ctx || !dots || !wide) {
        if (shown) {
          cv.style.visibility = "hidden";
          shown = false;
        }
        return;
      }
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const topBar = vw >= 1200 ? 0 : 56;
      const intro = vh * INTRO;
      // The journey runs from 40% of the way out of the stage to the end of the reel's intro.
      const s0 = heroTop + heroH * 0.4;
      const s1 = geo.reelTop - topBar + intro;
      const g = (y - s0) / Math.max(1, s1 - s0);
      if (g <= 0 || g >= 1) {
        if (shown) {
          ctx.clearRect(0, 0, vw, vh);
          cv.style.visibility = "hidden";
          shown = false;
        }
        return;
      }
      if (!shown) {
        cv.style.visibility = "visible";
        shown = true;
        color = cssVar("--silver");
      }

      // Where the portrait is now: its box under the CSS dolly (translateY 34cqh, scale 1 − 0.16·hs,
      // origin 50% 35%; depth.css). cqh is a hundredth of the hero's height.
      const sc = 1 - hs * 0.16;
      const ox = geo.bx + geo.bw * 0.5;
      const oy = geo.by + geo.bh * 0.35;
      const lift = hs * 0.34 * heroH;
      const heroScreen = heroTop - y;
      const portrait = (u: number, v: number) => [geo.heroLeft + ox + (geo.bx + u * geo.bw - ox) * sc, heroScreen + oy + (geo.by + v * geo.bh - oy) * sc + lift];

      // Where the first monitor is now: the reel stage (sticky at the top bar), the card centred,
      // flying in from 1200px back and turned 55° until it lands (the same maths as depth.css).
      const stageH = Math.max(640, vh - topBar);
      const stageTop = Math.max(topBar, geo.reelTop - y);
      const cw = Math.min(geo.rw * 0.44, stageH * 0.54 * 1.6, 840);
      const ch = cw / 1.6;
      const fly = smooth((vh * 0.6 - (geo.reelTop - y - topBar)) / (vh * 0.6 + intro));
      const k = clamp01(fly * 1.75);
      const depth = 1500 / (1500 + (1 - k) * 1200);
      const hw = (cw / 2) * depth;
      const hh = (ch / 2) * depth * Math.cos((1 - k) * 55 * (Math.PI / 180));
      const cx = geo.rl + geo.rw / 2;
      const cy = stageTop + stageH / 2;

      ctx.clearRect(0, 0, vw, vh);
      ctx.fillStyle = color;
      const d = dots;
      const size = Math.max(1.4, (geo.bw / PROJECTION.cellsX) * 0.62 * sc);
      for (let i = 0; i < d.length; i += 5) {
        const u = d[i], v = d[i + 1], z = d[i + 2], r1 = d[i + 3], r2 = d[i + 4];
        const [px, py] = portrait(u, v);
        // Loosen: each dot drifts off in its own direction, nearer ones (higher z) further.
        const loose = smooth(g / (0.3 + r1 * 0.15));
        const ang = r2 * Math.PI * 2;
        const reach = (24 + 70 * z + 40 * r1) * loose;
        const lx = px + Math.cos(ang) * reach;
        const ly = py + Math.sin(ang) * reach * 0.7 - 30 * loose * z;
        // Gather: a staggered flight onto the monitor, mapped across its face.
        const a = 0.28 + r1 * 0.3;
        const t = settle((g - a) / 0.42);
        const tx = cx + (u - 0.5) * 2 * hw;
        const ty = cy + (v - 0.5) * 2 * hh;
        const x = lx + (tx - lx) * t;
        const yy = ly + (ty - ly) * t;
        // In quickly; out as it lands in the glass.
        const alpha = smooth(g / 0.06) * (1 - smooth((t - 0.8) / 0.2)) * (0.55 + 0.45 * z);
        if (alpha < 0.02) continue;
        ctx.globalAlpha = alpha;
        const sz = size * (1 - 0.35 * t);
        ctx.fillRect(x - sz / 2, yy - sz / 2, sz, sz);
      }
      ctx.globalAlpha = 1;
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onScroll = () => {
      y = window.scrollY;
      schedule();
    };
    const relayout = () => {
      measure();
      wide = particles();
      y = window.scrollY;
      schedule();
    };
    measure();
    schedule();
    const ro = new ResizeObserver(relayout);
    ro.observe(hero);
    ro.observe(reel);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", relayout);
    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", relayout);
      hero.style.removeProperty("--hs");
    };
  }, [on]);

  if (!on) return null;
  return <canvas ref={canvas} className="handoff" aria-hidden="true" />;
}
