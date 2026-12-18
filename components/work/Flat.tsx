"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { work } from "@/content/ui";
import type { ReelItem } from "@/lib/media";
import { srcSet, type Frame } from "@/lib/frame";
import { FLAT_SIZES as SIZES, flatCards, viewOrigin, type Slide } from "@/lib/views";
import { setTake } from "@/lib/board/take";
import { prefersReducedMotion } from "@/lib/motion";
import { StatusDot } from "@/components/ui/Status";
import { Icon } from "@/components/ui/Icon";
import { Plate } from "@/components/reel/Feed";
import { ViewHead } from "./ViewHead";
import type { ViewProps } from "./WorkViews";

/**
 * Flat: every project as a card in a native-scrolling grid (one column under 900px, two above).
 * Each card is a scroll-snap carousel of its screens, the loop first where there is one, with the
 * next screen peeking in at the edge. Clicking a screen opens the board with the take.
 */
export function Flat({ items, switcher, frozen }: ViewProps) {
  const cards = useMemo(() => flatCards(items), [items]);
  const router = useRouter();

  // Back from the board at /work?view=flat#slug: that card, in view.
  useEffect(() => {
    const slug = decodeURIComponent(location.hash.slice(1));
    if (slug) document.getElementById(`flat-${slug}`)?.scrollIntoView({ block: "center", behavior: "instant" });
  }, []);

  const open = useCallback(
    (item: ReelItem, slide: HTMLElement | null) => {
      const r = slide?.getBoundingClientRect();
      const img = slide?.querySelector("img");
      if (r) setTake({ slug: item.slug, rect: { x: r.x, y: r.y, width: r.width, height: r.height }, src: img?.currentSrc, at: performance.now() }, viewOrigin("flat", item.slug));
      router.push(`/work/${item.slug}`, { scroll: false });
    },
    [router],
  );

  return (
    <section className="flat" aria-labelledby="flat-title">
      <ViewHead view="flat" switcher={switcher} id="flat-title" />
      <ol className="flat-grid">
        {cards.map(({ item, slides }, i) => (
          <li key={item.slug} id={`flat-${item.slug}`} style={{ "--i": i } as CSSProperties} data-lane={i % 2 ? "b" : "a"}>
            <Card item={item} slides={slides} open={open} frozen={frozen} eager={i < 2} />
          </li>
        ))}
      </ol>
    </section>
  );
}

function Card({ item, slides, open, frozen, eager }: { item: ReelItem; slides: Slide[]; open: (item: ReelItem, slide: HTMLElement | null) => void; frozen: boolean; eager: boolean }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const n = slides.length;

  // The counter follows whichever screen is mostly in view. No layout reads while scrolling.
  useEffect(() => {
    const sc = scroller.current;
    if (!sc || n < 2) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCur(Number((e.target as HTMLElement).dataset.slide));
      },
      { root: sc, threshold: 0.6 },
    );
    sc.querySelectorAll("[data-slide]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [n]);

  const slideEl = (k: number) => scroller.current?.querySelector<HTMLElement>(`[data-slide="${k}"]`) ?? null;
  const go = (k: number) => {
    const sc = scroller.current;
    const el = slideEl(Math.max(0, Math.min(n - 1, k)));
    if (sc && el) sc.scrollTo({ left: el.offsetLeft, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const onClick = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    open(item, (e.target as HTMLElement).closest<HTMLElement>("[data-slide]"));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      open(item, slideEl(cur));
    }
  };

  return (
    <article className="flat-card" data-kind={item.status.kind}>
      <div
        ref={scroller}
        className="flat-reel no-scrollbar"
        tabIndex={0}
        role="region"
        aria-label={`${item.name}: ${n} ${work.flat.screens}`}
        data-cursor="open"
        onClick={onClick}
        onKeyDown={onKey}
      >
        <ol className="flat-track">
          {slides.map((s, k) => (
            <li key={k} className="flat-slide" data-slide={k}>
              {s.kind === "plate" ? (
                <Plate item={item} />
              ) : s.kind === "video" ? (
                <Loop video={s.video} poster={s.poster} frozen={frozen} eager={eager} />
              ) : (
                <Img f={s.frame} eager={eager && k === 0} />
              )}
            </li>
          ))}
        </ol>
      </div>
      {n > 1 ? (
        <p className="sr-only" aria-live="polite">
          {work.flat.slide} {cur + 1} {work.flat.of} {n}
        </p>
      ) : null}
      <div className="flat-foot">
        <h2 className="flat-name">
          <a
            href={`/work/${item.slug}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              open(item, slideEl(cur));
            }}
          >
            {item.name}
          </a>
        </h2>
        <span className="label flat-sector text-steel">{item.sector}</span>
        <span className="label flat-status text-silver">
          <StatusDot kind={item.status.kind} />
          {item.status.label}
        </span>
        <span className="flat-ctl">
          <button type="button" className="flat-btn" onClick={() => go(cur - 1)} disabled={cur === 0 || n < 2} aria-label={work.flat.prev}>
            <Icon name="chev-l" size={12} />
          </button>
          <button type="button" className="flat-btn" onClick={() => go(cur + 1)} disabled={cur >= n - 1} aria-label={work.flat.next}>
            <Icon name="chev-r" size={12} />
          </button>
          <span className="label tnum flat-count" aria-hidden="true">
            <span className="text-chrome">{cur + 1}</span> <span className="text-steel">/ {n}</span>
          </span>
        </span>
        <span className="label tnum flat-year text-steel">{item.year}</span>
      </div>
    </article>
  );
}

function Img({ f, eager, decorative }: { f: Frame; eager?: boolean; decorative?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pre-generated variants with srcset; no optimiser round trip
    <img
      src={f.srcs[f.srcs.length - 1].src}
      srcSet={srcSet(f)}
      sizes={SIZES}
      alt={decorative ? "" : f.alt}
      width={f.width}
      height={f.height}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className="flat-img"
      data-artifact={f.kind === "artifact" || undefined}
      draggable={false}
    />
  );
}

/** The loop plays only while it's mostly in view, the tab is visible and motion is welcome. */
function Loop({ video, poster, frozen, eager }: { video: { mp4: string; webm: string }; poster: Frame; frozen: boolean; eager: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ok, setOk] = useState(true);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v || !ok || frozen || prefersReducedMotion()) return;
    let seen = false;
    const sync = () => {
      if (seen && !document.hidden) {
        v.preload = "auto";
        v.play().catch((e: DOMException) => e.name !== "AbortError" && setOk(false));
      } else v.pause();
    };
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        sync();
      },
      { threshold: 0.5 },
    );
    io.observe(v);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      v.pause();
    };
  }, [frozen, ok]);

  return (
    <>
      <Img f={poster} eager={eager} decorative />
      {ok ? (
        <video
          ref={ref}
          className="flat-img flat-video"
          data-on={on || undefined}
          muted
          loop
          playsInline
          preload="none"
          aria-label={work.flat.loop}
          tabIndex={-1}
          onPlaying={() => setOn(true)}
          onError={() => setOk(false)}
        >
          <source src={video.webm} type="video/webm" />
          <source src={video.mp4} type="video/mp4" />
        </video>
      ) : null}
    </>
  );
}
