"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { ui } from "@/content/ui";
import { framesSince, hhmm, timecode } from "@/lib/timecode";
import { FRAME, prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/cn";

const arrived = typeof performance !== "undefined" ? Date.now() - performance.now() : 0;

/**
 * LAGOS 02:14:07:19 WAT, ticking at 25 fps, with London and Texas beneath.
 * The server renders fixed-width placeholders; the client writes text nodes directly (no state),
 * so there is no hydration mismatch and no layout shift. Reduced motion: HH:MM, once a minute.
 * Hovering shows the frames since the visitor arrived.
 */
export function Timecode({ compact = false, className }: { compact?: boolean; className?: string }) {
  const tc = useRef<HTMLSpanElement>(null);
  const others = useRef<HTMLSpanElement>(null);
  const frames = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const lagos = site.clocks[0];
    const rest = site.clocks.slice(1);
    let raf = 0;
    let timer = 0;
    let lastMinute = -1;
    const still = prefersReducedMotion();

    const writeOthers = (now: Date) => {
      if (others.current) others.current.textContent = rest.map((c) => `${c.short} ${hhmm(now, c.tz)}`).join(" · ");
    };

    let lastWrite = 0;
    let visibleCheck = 0;
    let shown = true;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - visibleCheck > 1000) {
        visibleCheck = t;
        shown = !!tc.current?.offsetParent;
      }
      if (!shown || t - lastWrite < FRAME - 2) return;
      lastWrite = t;
      const now = new Date();
      if (tc.current) tc.current.textContent = timecode(now, lagos.tz);
      if (frames.current) frames.current.textContent = String(framesSince(arrived, Date.now()));
      const minute = now.getMinutes();
      if (minute !== lastMinute) {
        lastMinute = minute;
        writeOthers(now);
      }
    };

    const minuteTick = () => {
      const now = new Date();
      if (tc.current) tc.current.textContent = hhmm(now, lagos.tz);
      writeOthers(now);
      timer = window.setTimeout(minuteTick, 60_000 - (Date.now() % 60_000) + 20);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !still) raf = requestAnimationFrame(tick);
    };

    if (still) minuteTick();
    else raf = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div className={cn("group/tc relative tnum", className)}>
      <p className="label flex items-baseline gap-2 text-silver">
        <span className="text-steel">{compact ? site.clocks[0].short : site.clocks[0].label}</span>
        <span ref={tc} className="inline-block min-w-[11ch] text-chrome" suppressHydrationWarning>
          {ui.clock.placeholder}
        </span>
        <span className="text-steel">{site.location.zone}</span>
      </p>
      {compact ? null : (
        <p className="label mt-1 text-steel">
          <span ref={others} suppressHydrationWarning>
            LDN --:-- · TX --:--
          </span>
        </p>
      )}
      <p
        className="label pointer-events-none absolute left-0 top-full z-10 mt-1 whitespace-nowrap bg-graphite px-1.5 py-1 text-silver opacity-0 transition-opacity duration-[var(--f4)] group-hover/tc:opacity-100"
        aria-hidden="true"
      >
        <span ref={frames} suppressHydrationWarning>
          0
        </span>{" "}
        {ui.clock.frames}
      </p>
    </div>
  );
}
