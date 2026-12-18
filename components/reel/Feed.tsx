"use client";

import { useEffect, useRef, useState } from "react";
import type { ReelItem } from "@/lib/media";
import { srcSet, type Frame } from "@/lib/frame";
import { prefersReducedMotion } from "@/lib/motion";
import { StatusDot } from "@/components/ui/Status";

const SIZES = "(min-width: 1200px) 52vw, (min-width: 768px) 60vw, 84vw";

/**
 * A card's live feed. Its images carry empty alt: the card is a link named by its project, and every
 * screen is described in full on the board and in the list view. While its card is active it cycles through the product's strongest frames
 * every ~1.6s; each new frame arrives through a halftone dissolve. Stops when inactive, off screen,
 * in a hidden tab and under reduced motion.
 */
export function Feed({ frames, active, eager, video }: { frames: Frame[]; active: boolean; eager?: boolean; video?: { mp4: string; webm: string } }) {
  const [i, setI] = useState(0);
  const [videoOk, setVideoOk] = useState(true);
  const vid = useRef<HTMLVideoElement>(null);
  const playing = !!video && videoOk;
  const [prev, setPrev] = useState<number | null>(null);
  const iRef = useRef(0);

  // The loop plays only while its card is active, on screen and the tab is visible.
  useEffect(() => {
    const v = vid.current;
    if (!v || !playing) return;
    if (!active || prefersReducedMotion()) {
      v.pause();
      return;
    }
    let onScreen = true;
    const sync = () => {
      if (onScreen && !document.hidden) {
        v.preload = "auto";
        v.play().catch((e: DOMException) => e.name !== "AbortError" && setVideoOk(false));
      }
      else v.pause();
    };
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      sync();
    });
    io.observe(v);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      v.pause();
    };
  }, [active, playing]);

  useEffect(() => {
    if (!active || frames.length < 2 || prefersReducedMotion() || playing) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const cur = iRef.current;
      iRef.current = (cur + 1) % frames.length;
      setPrev(cur);
      setI(iRef.current);
    }, 1600);
    return () => clearInterval(id);
  }, [active, frames.length, playing]);

  // Warm the next frame so the dissolve never waits on the network.
  useEffect(() => {
    if (!active || frames.length < 2) return;
    const next = frames[(i + 1) % frames.length];
    const img = new Image();
    img.sizes = SIZES;
    img.srcset = srcSet(next);
  }, [active, frames, i]);

  const show = active && !playing ? i : 0;
  return (
    <>
      {prev !== null && active && prev !== show ? <FrameImg f={frames[prev]} className="reel-img" /> : null}
      <FrameImg key={show} f={frames[show]} className={prev !== null && active ? "reel-img halftone-in" : "reel-img"} eager={eager && show === 0} />
      {playing ? (
        <video
          ref={vid}
          className="reel-img reel-video"
          data-on={active || undefined}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
          onError={() => setVideoOk(false)}
        >
          <source src={video.webm} type="video/webm" />
          <source src={video.mp4} type="video/mp4" />
        </video>
      ) : null}
    </>
  );
}

function FrameImg({ f, className, eager }: { f: Frame; className: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pre-generated variants with srcset; no optimiser round trip
    <img
      src={f.srcs[f.srcs.length - 1].src}
      srcSet={srcSet(f)}
      sizes={SIZES}
      alt=""
      width={f.width}
      height={f.height}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={className}
      data-artifact={f.kind === "artifact" || undefined}
    />
  );
}

/** A typeset plate for work with no strong visual of its own: name, status and facts, stencilled. */
export function Plate({ item }: { item: ReelItem }) {
  return (
    <span className="reel-plate">
      <span className="label flex items-center gap-2 text-steel">
        <StatusDot kind={item.status.kind} />
        {item.sector}
      </span>
      <span className="reel-plate-name display chrome-text">{item.name}</span>
      <span className="flex flex-col gap-1">
        {(item.plate ?? []).map((line) => (
          <span key={line} className="label text-silver">
            {line}
          </span>
        ))}
      </span>
    </span>
  );
}
