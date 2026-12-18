"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { work, nav, ui } from "@/content/ui";
import type { ReelItem } from "@/lib/media";
import { setTake } from "@/lib/board/take";
import { tick } from "@/lib/sound";
import { depthOn } from "@/lib/theme";
import { cn } from "@/lib/cn";
import { StatusDot } from "@/components/ui/Status";
import { Icon } from "@/components/ui/Icon";
import { Feed, Plate } from "./Feed";

/** The 3D reel needs a fine pointer, room, and motion. Everything else gets the strip or the list. */
const Q3D = "(hover: hover) and (pointer: fine) and (min-width: 768px) and (prefers-reduced-motion: no-preference)";
const QSTRIP = "(prefers-reduced-motion: no-preference)";

const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

const pad = (n: number) => String(n).padStart(2, "0");

/** One product's stretch of scroll in the 3D reel, as a share of the viewport (matches reel.css). */
const SEGMENT = 0.7;
const segment = () => window.innerHeight * SEGMENT;
const topBar = () => (window.innerWidth >= 1200 ? 0 : 56);
/**
 * 3D prototype, home page only: a stretch of scroll at the top of the reel in which the monitors fly
 * in from depth before the first product holds (matches depth.css). /work keeps the plain maths.
 */
const INTRO = 0.35;
const smoothstep = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/**
 * The reel. One product in focus at a time, an index list, a description column, and a click that
 * opens the board. Wheel or trackpad moves one product per gesture; at either end the page scrolls
 * on, so nothing is ever trapped. ↑/↓, 1–9 and Enter work while the reel holds the screen.
 */
export function Reel({
  items,
  variant,
  extra,
  frozen,
}: {
  items: ReelItem[];
  variant: "page" | "section";
  /** Sits in the head between the title and the hint: the view switch on /work, links home. */
  extra?: ReactNode;
  /** Holds its place and ignores scroll and keys while another view takes over. */
  frozen?: boolean;
}) {
  const [active, setActive] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const activeRef = useRef(0);
  const stage = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const count = items.length;

  /** Sets the active product (from scroll position, the strip, or a direct call). */
  const cue = useCallback(
    (i: number) => {
      const next = Math.max(0, Math.min(count - 1, i));
      const cur = activeRef.current;
      if (cur === next) return;
      activeRef.current = next;
      setPrev(cur);
      setActive(next);
      tick();
      // Keyboard users keep their place: focus follows the cued card.
      const ae = document.activeElement as HTMLElement | null;
      if (ae?.dataset.card !== undefined && ae.dataset.card !== String(next)) {
        stage.current?.querySelector<HTMLElement>(`[data-card="${next}"]`)?.focus({ preventScroll: true });
      }
    },
    [count],
  );

  /** The intro's length in px (zero without the depth prototype or off the home page). */
  const intro = useCallback(() => (variant === "section" && depthOn() ? window.innerHeight * INTRO : 0), [variant]);

  /** Where product i sits in the page when the 3D reel is pinned. */
  const offsetFor = useCallback(
    (i: number) => {
      const el = stage.current;
      if (!el) return window.scrollY;
      return el.getBoundingClientRect().top + window.scrollY - topBar() + intro() + i * segment();
    },
    [intro],
  );

  /** Moves to product i: in the 3D reel by scrolling to its stretch, in the strip by centring it. */
  const go = useCallback(
    (i: number, from?: "strip") => {
      const next = Math.max(0, Math.min(count - 1, i));
      if (matchMedia(Q3D).matches) {
        window.scrollTo({ top: offsetFor(next), behavior: "smooth" });
        return;
      }
      cue(next);
      if (from !== "strip" && strip.current) {
        const li = strip.current.querySelectorAll("li")[next] as HTMLElement | undefined;
        li?.scrollIntoView({ behavior: matchMedia(QSTRIP).matches ? "smooth" : "auto", inline: "center", block: "nearest" });
      }
    },
    [count, cue, offsetFor],
  );

  // Return from the board lands on the same product: /work#slug.
  useEffect(() => {
    const slug = decodeURIComponent(location.hash.slice(1));
    const i = items.findIndex((it) => it.slug === slug);
    if (i >= 0) {
      activeRef.current = i;
      requestAnimationFrame(() => {
        setActive(i);
        if (matchMedia(Q3D).matches) {
          window.scrollTo({ top: offsetFor(i), behavior: "auto" });
          return;
        }
        const li = strip.current?.querySelectorAll("li")[i] as HTMLElement | undefined;
        li?.scrollIntoView({ behavior: "auto", inline: "center", block: "nearest" });
        if (variant === "section") stage.current?.scrollIntoView({ behavior: "auto", block: "start" });
      });
    }
  }, [items, offsetFor, variant]);

  /** The pinned stage holds the screen while the section's top has passed and its bottom hasn't. */
  const pinned = useCallback(() => {
    const el = stage.current;
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.top <= topBar() + 2 && r.bottom >= window.innerHeight - 2;
  }, []);

  // 3D reel: native scrolling through a tall section; each product owns one stretch of it.
  // Nothing intercepts the wheel, so nothing can skip, trap or let go early.
  useEffect(() => {
    if (frozen) return;
    let raf = 0;
    // Scroll position comes from the listener and the section's place in the page from a cache
    // refreshed on resize, so the frame callback never reads layout (which would be forced if
    // another frame callback had already written a style).
    let y = window.scrollY;
    let docTop = 0;
    const measure = () => {
      const el = stage.current;
      if (el) docTop = el.getBoundingClientRect().top + window.scrollY;
    };
    const update = () => {
      raf = 0;
      const el = stage.current;
      if (!el || !matchMedia(Q3D).matches) return;
      const top = docTop - y;
      const lead = intro();
      const progress = (topBar() - top - lead) / segment();
      cue(Math.round(progress));
      if (!depthOn()) return;
      // The monitor wall turns with the scroll itself (fractional index), not only the rounded one.
      const p = Math.min(count - 1, Math.max(0, progress));
      el.querySelectorAll<HTMLElement>(":scope .reel-track > li").forEach((li, i) => {
        li.style.setProperty("--fo", (i - p).toFixed(4));
        li.style.setProperty("--fao", Math.abs(i - p).toFixed(4));
      });
      // The fly-in: from the section's top 60% of the way down the screen to the end of the intro.
      const vh = window.innerHeight;
      const fly = lead ? smoothstep((vh * 0.6 - (top - topBar())) / (vh * 0.6 + lead)) : 1;
      el.style.setProperty("--fly", fly.toFixed(4));
    };
    const onScroll = () => {
      y = window.scrollY;
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      onScroll();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(document.body);
    // Arriving mid-section (from another view at the same depth), start on the product in front.
    onResize();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [count, cue, frozen, intro]);

  // 3D prototype: the glass catches a sheen that follows the pointer.
  useEffect(() => {
    const el = stage.current;
    if (!el || frozen || !depthOn()) return;
    let raf = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      raf = 0;
      el.style.setProperty("--mx", `${x.toFixed(1)}px`);
      el.style.setProperty("--my", `${y.toFixed(1)}px`);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !matchMedia(Q3D).matches) return;
      const r = el.getBoundingClientRect();
      x = e.clientX - (r.left + r.width / 2);
      y = e.clientY - (r.top + r.height / 2);
      if (!raf) raf = requestAnimationFrame(paint);
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onMove);
    };
  }, [frozen]);

  const open = useCallback(
    (i: number, card?: HTMLElement | null) => {
      const it = items[i];
      const rect = card?.getBoundingClientRect();
      const img = card?.querySelector("img");
      if (rect) {
        setTake(
          { slug: it.slug, rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }, src: img?.currentSrc, at: performance.now() },
          `${variant === "page" ? "/work" : "/"}#${it.slug}`,
        );
      }
      router.push(`/work/${it.slug}`, { scroll: false });
    },
    [items, router, variant],
  );

  // Keys while the reel holds the screen.
  useEffect(() => {
    if (frozen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || document.querySelector("dialog[open]")) return;
      if (!pinned() && !stage.current?.contains(document.activeElement)) return;
      const i = activeRef.current;
      if (e.key === "ArrowDown" && i < count - 1) {
        e.preventDefault();
        go(i + 1);
      } else if (e.key === "ArrowUp" && i > 0) {
        e.preventDefault();
        go(i - 1);
      } else if (/^[1-9]$/.test(e.key) && +e.key <= count) {
        go(+e.key - 1);
      } else if (e.key === "Enter" && !(document.activeElement instanceof HTMLAnchorElement) && !(document.activeElement instanceof HTMLButtonElement)) {
        open(i, stage.current?.querySelector<HTMLElement>(`[data-card="${i}"]`));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, frozen, go, open, pinned]);

  // Strip: the centred card is the active one.
  useEffect(() => {
    const sc = strip.current;
    if (!sc) return;
    let raf = 0;
    const onScroll = () => {
      if (matchMedia(Q3D).matches) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const mid = sc.scrollLeft + sc.clientWidth / 2;
        let best = 0;
        let bestD = Infinity;
        sc.querySelectorAll<HTMLElement>(":scope > ol > li").forEach((li, i) => {
          const d = Math.abs(li.offsetLeft + li.offsetWidth / 2 - mid);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        });
        cue(best);
      });
    };
    sc.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      sc.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [cue]);

  // (No drag handlers: on desktop the page scrolls natively through the reel.)
  const it = items[active];
  const navCue = nav.find((n) => n.id === "work")!;
  const Heading = variant === "page" ? "h1" : "h2";

  return (
    <section
      ref={stage}
      id={variant === "section" ? "reel" : undefined}
      className="reel"
      data-variant={variant}
      aria-labelledby={`reel-title-${variant}`}
      style={{ "--n": count } as CSSProperties}
    >
      <div className="reel-stage">
      <div className="reel-head">
        <div className="flex items-center gap-3">
          <span className="label border border-seam-strong px-1.5 py-0.5 text-chrome">{navCue.cue}</span>
          <Heading id={`reel-title-${variant}`} className="label text-steel">
            {work.plain} · <span className="text-silver">{work.title}</span>
          </Heading>
        </div>
        {extra}
        <p className="label reel-hint text-steel">
          <span className="reel-hint-fine">{work.hint}</span>
          <span className="reel-hint-touch">{work.hintTouch}</span>
        </p>
      </div>

      <div className="reel-name" aria-hidden="true">
        {prev !== null && prev !== active ? (
          <span key={`out-${prev}-${active}`} className="reel-name-out display chrome-text">
            {items[prev].name}
          </span>
        ) : null}
        <span key={`in-${active}`} className={cn("display chrome-text", prev !== null && "reel-name-in")}>
          {it.name}
        </span>
      </div>

      <div ref={strip} className="reel-viewport no-scrollbar">
        <ol className="reel-track">
          {items.map((item, i) => {
            const o = i - active;
            const style = { "--o": o, "--ao": Math.abs(o) } as CSSProperties;
            return (
              <li key={item.slug} style={style} data-active={i === active || undefined} data-far={Math.abs(o) > 2 || undefined}>
                <Link
                  href={`/work/${item.slug}`}
                  scroll={false}
                  data-card={i}
                  data-kind={item.status.kind}
                  data-cursor="open"
                  className="reel-card"
                  onFocus={() => go(i)}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    if (i !== active && matchMedia(Q3D).matches) {
                      go(i);
                      return;
                    }
                    open(i, e.currentTarget);
                  }}
                >
                  <span className="reel-frame">
                    {item.feed.length ? <Feed frames={item.feed} active={i === active} eager={variant === "page" && i < 2} video={item.video} /> : <Plate item={item} />}
                  </span>
                  <span className="reel-bezel" aria-hidden="true">
                    <span data-face="top" />
                    <span data-face="bottom" />
                    <span data-face="left" />
                    <span data-face="right" />
                  </span>
                  <span className="reel-overlay" aria-hidden="true">
                    <span className="safe safe-action" />
                    <span className="safe safe-title" />
                    <span className="label reel-src">
                      {work.source} {pad(i + 1)}: {item.name}
                    </span>
                    <span className="label reel-open">
                      {work.open} <Icon name="return" size={12} />
                    </span>
                  </span>
                  <span className="sr-only">
                    {item.name}. {item.status.label}. {work.openBoard}
                  </span>
                  <span className="reel-card-meta" aria-hidden="true">
                    <span className="flex items-center justify-between gap-3">
                      <span className="font-display text-[1.25rem] font-[760] uppercase leading-none text-chrome [font-stretch:115%]">{item.name}</span>
                      <span className="label flex items-center gap-2 text-silver">
                        <StatusDot kind={item.status.kind} />
                        {item.status.label.split(" · ")[0]}
                      </span>
                    </span>
                    <span className="reel-card-line mt-2 block text-[0.9375rem] leading-snug text-silver">{item.line}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>

      <p className="reel-counter label tnum" aria-hidden="true">
        <span className="text-chrome">{pad(active + 1)}</span> <span className="text-steel">/ {pad(count)}</span>
      </p>


      <div className="reel-caption" aria-live="polite">
        <p className="label flex items-center gap-2 text-silver">
          <StatusDot kind={it.status.kind} />
          {it.status.label}
        </p>
        <p className="reel-caption-name font-display text-[1.75rem] font-[760] uppercase leading-[0.95] text-chrome [font-stretch:115%]">{it.name}</p>
        <p className="text-[0.9375rem] leading-snug text-silver">{it.line}</p>
        <dl className="label grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-steel">
          {it.role ? (
            <>
              <dt>{work.role}</dt>
              <dd className="text-silver">{it.role}</dd>
            </>
          ) : null}
          <dt>{work.year}</dt>
          <dd className="text-silver">{it.period ?? it.year}</dd>
        </dl>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <button type="button" onClick={() => open(active, stage.current?.querySelector<HTMLElement>(`[data-card="${active}"]`))} className="reel-open-btn label-lg">
            {work.openBoard}
            <Icon name="arrow-e" size={14} />
          </button>
          {it.link ? (
            <a href={it.link.href} target="_blank" rel="noopener" data-cursor="newtab" className="label inline-flex items-center gap-1.5 text-silver hover:text-chrome">
              {it.link.kind === "live" ? it.link.label : work.links[it.link.kind]}
              <Icon name="arrow-ne" size={12} />
              <span className="sr-only"> ({ui.external})</span>
            </a>
          ) : null}
        </div>
      </div>
      <nav className="reel-index" aria-label={work.index}>
        <ol>
          {items.map((item, i) => (
            <li key={item.slug}>
              <button type="button" onClick={() => go(i)} aria-current={i === active || undefined} className="reel-row label">
                <span className="tnum text-steel">{pad(i + 1)}</span>
                <span className="reel-row-name">{item.name}</span>
                <span className="reel-row-sector">{item.sector}</span>
                <span className="reel-row-status">
                  <StatusDot kind={item.status.kind} />
                  <span className="sr-only">{item.status.label}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      </div>
    </section>
  );
}
