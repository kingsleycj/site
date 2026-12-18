"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { timecode } from "@/lib/timecode";
import { FRAME, prefersReducedMotion } from "@/lib/motion";

/** A small ticking timecode for the active monitor. Writes text directly; no state. */
export function CardClock({ className }: { className?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const tz = site.location.tz;
    const write = () => {
      if (el.current) el.current.textContent = timecode(new Date(), tz);
    };
    if (prefersReducedMotion()) {
      write();
      return;
    }
    let last = 0;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (t - last < FRAME - 2) return;
      last = t;
      write();
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <span ref={el} className={className} suppressHydrationWarning>
      --:--:--:--
    </span>
  );
}
