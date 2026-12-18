"use client";

import { useEffect, useRef } from "react";
import { ui } from "@/content/ui";
import { finePointer, prefersReducedMotion } from "@/lib/motion";

/**
 * The follow spot: a 10px silver ring that trails the pointer with a frame-rate-independent lerp
 * (1 − 0.9^(dt·60)), plus a centre point that never lags so clicks stay precise. Over links it
 * fills with infrared; over special areas a label reads DRAG, OPEN, CLOSE or NEW TAB.
 * Fine pointers only. The native cursor comes back on inputs and selectable text.
 * Reduced motion: no lerp.
 */
const LABELS: Record<string, string> = {
  drag: ui.cursor.drag,
  open: ui.cursor.open,
  close: ui.cursor.close,
  newtab: ui.cursor.newTab,
};
const GLYPHS: Record<string, string> = { open: "⏎", close: "✕", newtab: "↗", drag: "" };
const TEXTY = "input, textarea, select, [contenteditable], p, li, dd, dt, blockquote, figcaption, td, th, h1, h2, h3, h4, label";

export function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!finePointer()) return;
    const root = document.documentElement;
    root.classList.add("has-cursor");
    const still = prefersReducedMotion();
    let x = -100, y = -100, rx = -100, ry = -100;
    let last = performance.now();
    let raf = 0;
    let visible = false;
    let mode = "";
    let label = "";

    const setState = (target: Element | null) => {
      const special = target?.closest<HTMLElement>("[data-cursor]");
      const interactive = target?.closest("a, button, [role='button'], summary, [data-cursor]");
      const texty = !interactive && target?.closest(TEXTY);
      const nextMode = special?.dataset.cursor ?? (interactive ? "link" : texty ? "text" : "");
      if (nextMode === mode && (special?.dataset.cursorLabel ?? "") === label) return;
      mode = nextMode;
      label = special?.dataset.cursorLabel ?? "";
      ring.current?.setAttribute("data-mode", mode);
      dot.current?.setAttribute("data-mode", mode);
      if (pill.current) {
        const text = label || LABELS[mode] || "";
        pill.current.textContent = text ? `${text}${GLYPHS[mode] ? " " + GLYPHS[mode] : ""}` : "";
        pill.current.setAttribute("data-on", text ? "true" : "false");
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      if (!visible) {
        visible = true;
        rx = x;
        ry = y;
        root.setAttribute("data-cursor-visible", "");
      }
      setState(e.target as Element);
    };
    const onLeave = () => {
      visible = false;
      root.removeAttribute("data-cursor-visible");
    };
    // Content moves under a still pointer when the page scrolls (the reel, the board), so the
    // label is re-read once the scroll settles rather than waiting for the next mouse move.
    let settle = 0;
    const onScroll = () => {
      if (!visible) return;
      clearTimeout(settle);
      settle = window.setTimeout(() => setState(document.elementFromPoint(x, y)), 90);
    };
    const onDown = () => ring.current?.setAttribute("data-down", "");
    const onUp = () => ring.current?.removeAttribute("data-down");

    const frame = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      const k = still ? 1 : 1 - Math.pow(0.9, (dt / 1000) * 60);
      rx += (x - rx) * k;
      ry += (y - ry) * k;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (pill.current) pill.current.style.transform = `translate3d(${rx + 14}px, ${ry + 12}px, 0)`;
      raf = requestAnimationFrame(frame);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      root.classList.remove("has-cursor");
      root.removeAttribute("data-cursor-visible");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
      clearTimeout(settle);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  return (
    <div aria-hidden="true" className="cursor-layer">
      <div ref={ring} className="cursor-ring" />
      <div ref={dot} className="cursor-dot" />
      <div ref={pill} className="cursor-pill label" data-on="false" />
    </div>
  );
}
