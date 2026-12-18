"use client";

import { useEffect, useRef } from "react";
import { finePointer, prefersReducedMotion } from "@/lib/motion";

/**
 * The page background is perforated metal: a dot grid barely visible on black. Within ~280px of
 * the pointer the holes catch the light, like a follow spot passing over a speaker grille.
 * The lit patch is one small element moved with transforms; its inner pattern counter-moves so the
 * dots stay on the grid. When the pointer rests, a slow light sweeps across every ~12s.
 * Static on touch devices and under reduced motion.
 */
const PITCH = 8;
const R = 280;
/** Over anything meant to be read, the light dims so the dots never compete with the words. */
const READABLE = "p, li, dd, dt, h1, h2, h3, h4, label, input, textarea, select, blockquote, figcaption, td, th, a, button, [data-readable]";

export function Grille() {
  const lit = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!finePointer() || prefersReducedMotion()) return;
    let x = window.innerWidth * 0.6;
    let y = window.innerHeight * 0.4;
    let tx = x, ty = y;
    let raf = 0;
    let lastMove = performance.now();
    let sweepStart = 0;
    let last = performance.now();

    const place = (px: number, py: number) => {
      const ox = px - R;
      const oy = py - R;
      if (lit.current) lit.current.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
      const mx = ((ox % PITCH) + PITCH) % PITCH;
      const my = ((oy % PITCH) + PITCH) % PITCH;
      if (inner.current) inner.current.style.transform = `translate3d(${-mx}px, ${-my}px, 0)`;
    };

    let dim = false;
    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      lastMove = performance.now();
      sweepStart = 0;
      lit.current?.setAttribute("data-on", "");
      const over = !!(e.target as Element | null)?.closest?.(READABLE);
      if (over !== dim) {
        dim = over;
        if (over) lit.current?.setAttribute("data-dim", "");
        else lit.current?.removeAttribute("data-dim");
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      const idle = now - lastMove;
      if (idle > 4000) {
        // Ambient sweep: a light crosses the page diagonally every ~12s.
        if (!sweepStart) sweepStart = now;
        const p = ((now - sweepStart) % 12000) / 12000;
        const w = window.innerWidth + 2 * R;
        tx = -R + p * w;
        ty = window.innerHeight * (0.25 + 0.5 * p);
      }
      const k = 1 - Math.pow(0.82, (dt / 1000) * 60);
      x += (tx - x) * k;
      y += (ty - y) * k;
      place(x, y);
      raf = requestAnimationFrame(frame);
    };

    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div aria-hidden="true" className="grille">
      <div ref={lit} className="grille-lit">
        <div ref={inner} className="grille-lit-dots" />
      </div>
    </div>
  );
}
