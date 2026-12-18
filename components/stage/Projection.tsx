"use client";

import { useEffect, useId, useRef, useState } from "react";
import { site } from "@/content/site";
import { home } from "@/content/ui";
import { canUseGL } from "@/lib/gl";
import { cn } from "@/lib/cn";

const BASE = "/images/projection";

/**
 * The portrait as a projection. The dithered poster paints first (it's the LCP image); on capable
 * devices the WebGL projection loads after idle, renders the identical dots, and fades in over it.
 * Everywhere else a colour layer mounts after idle over the poster. Either way the portrait turns to
 * colour now and then (lib/reveal.ts); hover or focus brings it up, and the Colour control holds it
 * (it's the only way under reduced motion). Under forced colours: the black-and-white poster only.
 * Broadcast safe-area marks frame it: title safe at 90%, action safe at 93%.
 */
export function Projection({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const handle = useRef<{ destroy(): void; setPinned(v: boolean): void } | null>(null);
  const pinnedRef = useRef(false);
  const [live, setLive] = useState(false);
  const [layer, setLayer] = useState<string>();
  const [pinned, setPinned] = useState(false);
  const hint = useId();

  useEffect(() => {
    const el = box.current;
    if (!el || matchMedia("(forced-colors: active)").matches) return;
    const name = el.closest(".hero")?.querySelector<HTMLElement>(".hero-name h1") ?? null;
    // The follow spot needs a pointer; phones keep the poster (and their battery).
    const capable = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 768px)").matches && (navigator.hardwareConcurrency ?? 4) >= 4;
    let cancelled = false;
    const start = async () => {
      if (capable && canUseGL() && canvas.current) {
        const { startProjection } = await import("@/lib/gl/projection");
        if (cancelled || !canvas.current) return;
        handle.current = await startProjection(canvas.current, { base: BASE, box: el, name, onReady: () => !cancelled && setLive(true) }).catch(() => null);
      }
      if (!handle.current && !cancelled) {
        const { startPoster } = await import("@/lib/reveal-poster");
        if (!cancelled) handle.current = startPoster(el, { src: `${BASE}/colour.webp`, name, mount: setLayer });
      }
      if (cancelled) handle.current?.destroy();
      else handle.current?.setPinned(pinnedRef.current);
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const id = w.requestIdleCallback ? w.requestIdleCallback(() => void start(), { timeout: 1500 }) : window.setTimeout(() => void start(), 600);
    return () => {
      cancelled = true;
      if (w.cancelIdleCallback) w.cancelIdleCallback(id);
      else clearTimeout(id);
      handle.current?.destroy();
      handle.current = null;
    };
  }, []);

  const toggle = () => {
    pinnedRef.current = !pinnedRef.current;
    setPinned(pinnedRef.current);
    handle.current?.setPinned(pinnedRef.current);
  };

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
        className={cn("projection-poster absolute inset-0 h-full w-full", live && "is-covered")}
      />
      {layer && (
        // eslint-disable-next-line @next/next/no-img-element -- a pre-graded cut-out, masked by CSS
        <img src={layer} alt="" aria-hidden="true" width={672} height={900} loading="lazy" decoding="async" className="projection-colour absolute inset-0 h-full w-full" />
      )}
      <canvas ref={canvas} aria-hidden="true" className={cn("projection-canvas absolute inset-0 h-full w-full", live && "is-live")} />
      <button type="button" className="projection-toggle label" aria-pressed={pinned} aria-describedby={hint} onClick={toggle}>
        <span aria-hidden="true" className="projection-toggle-lamp" />
        {home.colour.label}
      </button>
      <span id={hint} hidden>
        {home.colour.hint}
      </span>
    </div>
  );
}
