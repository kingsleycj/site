"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { damp, prefersReducedMotion } from "@/lib/motion";

/**
 * Display type that breathes along the width axis: wide (125) at rest, drawn in toward 112 by
 * scroll velocity and pointer speed, clamped and smoothed. Writes one CSS variable; no state.
 * Reduced motion: stays at rest.
 */
export function Breath({ children, className }: { children: ReactNode; className?: string }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let raf = 0;
    let energy = 0;
    let target = 0;
    let lastY = window.scrollY;
    let lastT = performance.now();
    let lastPX = 0, lastPY = 0, lastPT = 0;
    let shown = 125;

    // Scroll position is read in the listener, not the frame, so the frame never forces a layout.
    let y = window.scrollY;
    const frame = (now: number) => {
      const dt = Math.min(100, now - lastT);
      lastT = now;
      const sv = Math.abs(y - lastY) / Math.max(1, dt);
      lastY = y;
      target = Math.max(target * Math.pow(0.9, dt / 16.7), Math.min(1, sv * 0.35));
      energy += (target - energy) * damp(0.12, dt);
      const stretch = 125 - energy * 13;
      if (Math.abs(stretch - shown) > 0.15) {
        shown = stretch;
        el.current?.style.setProperty("--wdth", `${stretch.toFixed(1)}%`);
      }
      raf = energy > 0.002 || target > 0.002 ? requestAnimationFrame(frame) : 0;
    };
    const kick = () => {
      if (!raf) {
        lastT = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    const onPointer = (e: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(1, now - lastPT);
      const v = Math.hypot(e.clientX - lastPX, e.clientY - lastPY) / dt;
      lastPX = e.clientX;
      lastPY = e.clientY;
      lastPT = now;
      if (dt < 100) target = Math.max(target, Math.min(1, v * 0.18));
      kick();
    };
    const onScroll = () => {
      y = window.scrollY;
      kick();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <div ref={el} className={className} style={{ fontStretch: "var(--wdth, 125%)" }}>
      {children}
    </div>
  );
}
