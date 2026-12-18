"use client";

import { useEffect, useRef } from "react";
import { nobr } from "@/lib/typo";

/**
 * The About text as a teleprompter: one line at a time passes through a reading band at 40% of the
 * viewport, marked by a thin infrared rule. The line in the band is chrome; the rest wait in steel.
 * CSS scroll-driven animations where supported, an IntersectionObserver otherwise, and a plain
 * column under reduced motion.
 */
export function Teleprompter({ paragraphs }: { paragraphs: string[][] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (CSS.supports("animation-timeline: view()")) return;
    const el = root.current;
    if (!el) return;
    el.dataset.fallback = "";
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle("is-reading", e.isIntersecting)),
      { rootMargin: "-40% 0px -58% 0px" },
    );
    el.querySelectorAll(".prompter-line").forEach((l) => io.observe(l));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={root} className="prompter">
      <div className="prompter-band" aria-hidden="true" />
      {paragraphs.map((lines, i) => (
        <div key={i} className="prompter-para">
          {lines.map((l) => (
            <p key={l} className="prompter-line">
              {nobr(l)}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}
