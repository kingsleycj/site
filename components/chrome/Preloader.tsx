"use client";

import { useEffect, useRef } from "react";
import { ui } from "@/content/ui";
import { PRELOAD_KEY } from "@/lib/theme";
import { FRAME } from "@/lib/motion";

export const BARS = ["#e9ebee", "#c3c7cd", "#9da2a9", "#777c84", "#52565d", "#2c2f34", "#0b0b0d"];

/**
 * Bars and tone, first visit per session only, 1.4s at most: seven monochrome bars from chrome to
 * black plus one infrared and one ultraviolet, PROGRAM START, and a timecode that counts while the
 * page actually loads. Then the bars collapse to a line and cut to the stage.
 * The server-rendered page is underneath the whole time; this layer is aria-hidden. The head script
 * only shows it when it should; a CSS failsafe hides it even if this never runs.
 */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const tc = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (!html.hasAttribute("data-preload")) return;
    try {
      sessionStorage.setItem(PRELOAD_KEY, "1");
    } catch {}
    const start = performance.now();
    let raf = 0;
    let done = false;
    let progress = 0;
    const steps: Promise<unknown>[] = [
      document.fonts?.ready ?? Promise.resolve(),
      new Promise((r) => (document.readyState === "complete" ? r(0) : window.addEventListener("load", r, { once: true }))),
    ];
    let settled = 0;
    steps.forEach((p) => p.then(() => (settled += 1)));

    const finish = () => {
      if (done) return;
      done = true;
      root.current?.setAttribute("data-out", "");
      window.setTimeout(() => html.removeAttribute("data-preload"), 8 * FRAME);
    };

    const frame = (now: number) => {
      const t = now - start;
      const target = Math.min(1, (settled / steps.length) * 0.8 + Math.min(0.2, t / 3000));
      progress += (target - progress) * 0.2;
      if (tc.current) {
        const ff = Math.floor(t / FRAME);
        const s = Math.floor(ff / 25);
        tc.current.textContent = `00:00:${String(s).padStart(2, "0")}:${String(ff % 25).padStart(2, "0")}`;
      }
      if (bar.current) bar.current.style.transform = `scaleX(${progress.toFixed(3)})`;
      if ((settled === steps.length && t > 700) || t > 1300) {
        if (bar.current) bar.current.style.transform = "scaleX(1)";
        finish();
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={root} className="preloader" aria-hidden="true">
      <div className="preloader-card">
        <div className="preloader-bars">
          {BARS.map((c) => (
            <span key={c} style={{ background: c }} />
          ))}
          <span className="bg-ir" />
          <span className="bg-uv" />
        </div>
        <div className="preloader-meta label">
          <span className="text-chrome">{ui.preloader.start}</span>
          <span ref={tc} className="tnum text-silver">
            00:00:00:00
          </span>
        </div>
        <span className="preloader-progress">
          <span ref={bar} />
        </span>
      </div>
    </div>
  );
}
