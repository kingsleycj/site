"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { canUseGL } from "@/lib/gl";
import { cn } from "@/lib/cn";

/**
 * The portrait as a projection. The dithered poster paints first (it's the LCP image); on capable
 * devices the WebGL projection loads after idle, renders the identical dots, and fades in over it.
 * Broadcast safe-area marks frame it: title safe at 90%, action safe at 93%.
 * With the house lights up it's the colour photograph instead (loaded only then), and the
 * projection pauses.
 */
export function Projection({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    // The follow spot needs a pointer; phones keep the poster (and their battery).
    const capable = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 768px)").matches && (navigator.hardwareConcurrency ?? 4) >= 4;
    if (!capable || !canUseGL()) return;
    let handle: { destroy(): void; setVisible(v: boolean): void } | null = null;
    let cancelled = false;
    let io: IntersectionObserver | null = null;
    let themes: MutationObserver | null = null;
    const start = async () => {
      const { startProjection } = await import("@/lib/gl/projection");
      if (cancelled || !canvas.current) return;
      try {
        handle = await startProjection(canvas.current, "/images/projection", () => !cancelled && setLive(true));
      } catch {
        handle = null;
      }
      if (cancelled) {
        handle?.destroy();
        return;
      }
      if (handle && box.current) {
        // Renders only while on screen and in the dark theme (the light theme shows the photograph).
        let onScreen = true;
        const sync = () => handle?.setVisible(onScreen && document.documentElement.getAttribute("data-theme") !== "light");
        io = new IntersectionObserver(([e]) => {
          onScreen = e.isIntersecting;
          sync();
        }, { rootMargin: "100px" });
        io.observe(box.current);
        themes = new MutationObserver(sync);
        themes.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        sync();
      }
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const id = w.requestIdleCallback ? w.requestIdleCallback(() => void start(), { timeout: 1500 }) : window.setTimeout(() => void start(), 600);
    return () => {
      cancelled = true;
      if (w.cancelIdleCallback) w.cancelIdleCallback(id);
      else clearTimeout(id);
      io?.disconnect();
      themes?.disconnect();
      handle?.destroy();
    };
  }, []);

  return (
    <div ref={box} className={cn("projection relative aspect-[1120/1500]", className)}>
      <span aria-hidden="true" className="safe safe-action" />
      <span aria-hidden="true" className="safe safe-title" />
      {/* eslint-disable-next-line @next/next/no-img-element -- a pre-dithered lossless poster; resizing it would smear the dots */}
      <img
        src={site.photo.poster}
        alt={site.photo.alt}
        width={1120}
        height={1500}
        fetchPriority="high"
        decoding="async"
        className="projection-poster absolute inset-0 h-full w-full"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- hidden (and so never fetched) until the house lights go up */}
      <img
        src={site.photo.light}
        alt={site.photo.altLight}
        width={1120}
        height={1500}
        loading="lazy"
        decoding="async"
        className="projection-light absolute inset-0 h-full w-full"
      />
      <canvas ref={canvas} aria-hidden="true" className={cn("projection-canvas absolute inset-0 h-full w-full", live && "is-live")} />
    </div>
  );
}
