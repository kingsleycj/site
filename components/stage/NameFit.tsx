"use client";

import { useEffect, useRef } from "react";

/**
 * Tucks the last corner of NWEKE's final E behind the portrait's shoulder, whatever the stage width
 * (the rail tucks and pins, screens vary). It measures where the text ends, reads the silhouette's
 * left edge at that height from a table sampled off the portrait's alpha, and slides the second line
 * with a transform. If KINGSLEY would reach the jaw, the name scales down first. Landscape stage only.
 */

/** Silhouette's left edge (share of portrait width) from y = 0.30 to 0.94 of its height, every 0.02. */
const EDGE = [
  0.276, 0.28, 0.286, 0.294, 0.266, 0.266, 0.275, 0.288, 0.305, 0.32, 0.33, 0.34, 0.353, 0.363, 0.365, 0.35, 0.32, 0.296, 0.276, 0.237, 0.182, 0.121, 0.08,
  0.059, 0.041, 0.026, 0.009, 0, 0, 0, 0, 0, 0,
];
const edgeAt = (y: number) => {
  const i = Math.min(EDGE.length - 1, Math.max(0, (y - 0.3) / 0.02));
  const a = Math.floor(i);
  const b = Math.min(EDGE.length - 1, a + 1);
  return EDGE[a] + (EDGE[b] - EDGE[a]) * (i - a);
};

/** How far the final E's bottom corner tucks behind the shoulder, in ems. */
const TUCK = 0.14;

function textRect(el: Element): DOMRect | null {
  const node = Array.from(el.childNodes).find((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
  if (!node) return null;
  const range = document.createRange();
  range.selectNodeContents(node);
  return range.getBoundingClientRect();
}

export function NameFit() {
  const probe = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const hero = probe.current?.closest<HTMLElement>(".hero");
    const h1 = hero?.querySelector<HTMLElement>(".hero-name h1");
    const lines = h1 ? Array.from(h1.children) : [];
    const portrait = hero?.querySelector<HTMLElement>(".hero-portrait");
    if (!hero || !h1 || lines.length < 2 || !portrait) return;
    const landscape = matchMedia("(orientation: landscape) and (min-width: 768px)");

    let raf = 0;
    const fit = () => {
      raf = 0;
      hero.style.removeProperty("--name-scale");
      hero.style.removeProperty("--nweke-shift");
      if (!landscape.matches) return;
      const box = portrait.getBoundingClientRect();
      // The shoulder slopes outward going down, so measure near the foot of the letters: only the
      // E's bottom corner slips behind the shoulder and the rest of the name stays whole.
      const edge = (r: DOMRect, at = 0.8) => box.left + edgeAt((r.top + r.height * at - box.top) / box.height) * box.width;
      const fs = parseFloat(getComputedStyle(h1).fontSize);

      // KINGSLEY must clear the jaw by a little.
      const k = textRect(lines[0]);
      let scale = 1;
      if (k) {
        const room = edge(k, 0.5) - 0.2 * fs - k.left;
        if (k.width > room) scale = Math.max(0.7, room / k.width);
      }
      if (scale < 1) hero.style.setProperty("--name-scale", scale.toFixed(4));

      // NWEKE's final E tucks behind the shoulder.
      const n = textRect(lines[1]);
      if (!n) return;
      const shift = (edge(n) + TUCK * fs * scale - n.right) / scale;
      hero.style.setProperty("--nweke-shift", `${shift.toFixed(1)}px`);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(fit);
    };
    schedule();
    document.fonts?.ready.then(schedule);
    const ro = new ResizeObserver(schedule);
    ro.observe(hero);
    landscape.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      landscape.removeEventListener("change", schedule);
    };
  }, []);

  return <span ref={probe} hidden />;
}
