"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { work, nav, ui } from "@/content/ui";
import type { ReelItem } from "@/lib/media";
import { setTake } from "@/lib/board/take";
import { tick } from "@/lib/sound";
import { cn } from "@/lib/cn";
import { StatusDot } from "@/components/ui/Status";
import { Icon } from "@/components/ui/Icon";
import { Feed, Plate } from "./Feed";
import { CardClock } from "./CardClock";

/** The 3D reel needs a fine pointer, room, and motion. Everything else gets the strip or the list. */
const Q3D = "(hover: hover) and (pointer: fine) and (min-width: 768px) and (prefers-reduced-motion: no-preference)";
const QSTRIP = "(prefers-reduced-motion: no-preference)";

const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The reel. One product in focus at a time, an index list, a description column, and a click that
 * opens the board. Wheel or trackpad moves one product per gesture; at either end the page scrolls
 * on, so nothing is ever trapped. ↑/↓, 1–9 and Enter work while the reel holds the screen.
 */
export function Reel({ items, variant }: { items: ReelItem[]; variant: "page" | "section" }) {
  const [active, setActive] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const activeRef = useRef(0);
  const stage = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const count = items.length;

  const go = useCallback(
    (i: number, from?: "strip") => {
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
      if (from !== "strip" && strip.current && !matchMedia(Q3D).matches) {
        const li = strip.current.querySelectorAll("li")[next] as HTMLElement | undefined;
        li?.scrollIntoView({ behavior: matchMedia(QSTRIP).matches ? "smooth" : "auto", inline: "center", block: "nearest" });
      }
    },
    [count],
  );

  // Return from the board lands on the same product: /work#slug.
  useEffect(() => {
    const slug = decodeURIComponent(location.hash.slice(1));
    const i = items.findIndex((it) => it.slug === slug);
    if (i >= 0) {
      activeRef.current = i;
      requestAnimationFrame(() => {
        setActive(i);
        const li = strip.current?.querySelectorAll("li")[i] as HTMLElement | undefined;
        if (!matchMedia(Q3D).matches) li?.scrollIntoView({ behavior: "auto", inline: "center", block: "nearest" });
        if (variant === "section") stage.current?.scrollIntoView({ behavior: "auto", block: "start" });
      });
    }
  }, [items, variant]);

  /** The reel holds the screen when its top sits at the top of the viewport (below the top bar). */
  const engaged = useCallback(() => {
    const el = stage.current;
    if (!el) return false;
    const top = el.getBoundingClientRect().top;
    const bar = window.innerWidth >= 1200 ? 0 : 56;
    return Math.abs(top - bar) < 24;
  }, []);

  // Wheel and trackpad: one product per gesture, release at the ends.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let lock = 0;
    let lastMag = 0;
    let lastT = 0;
    let acc = 0;
    let idx = 0;
    const onWheel = (e: WheelEvent) => {
      if (!matchMedia(Q3D).matches || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const dir = Math.sign(e.deltaY);
      idx = activeRef.current;
      const atEdge = (dir > 0 && idx >= count - 1) || (dir < 0 && idx <= 0);
      if (atEdge || !engaged()) return;
      e.preventDefault();
      const now = performance.now();
      const mag = Math.abs(e.deltaY);
      const quiet = now - lastT > 140;
      const harder = mag > lastMag * 1.6 + 6 && now - lock > 260;
      lastT = now;
      lastMag = mag;
      if (now < lock && !quiet && !harder) return;
      acc += e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      if (Math.abs(acc) < 24 && !quiet) return;
      acc = 0;
      lock = now + 420;
      go(idx + dir);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [count, engaged, go]);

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
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || document.querySelector("dialog[open]")) return;
      if (!engaged() && !stage.current?.contains(document.activeElement)) return;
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
  }, [count, engaged, go, open]);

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
        go(best, "strip");
      });
    };
    sc.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      sc.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [go]);

  // Mouse drag on the 3D reel: drag up or down to cue.
  const drag = useRef<{ y: number; moved: boolean } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !matchMedia(Q3D).matches) return;
    drag.current = { y: e.clientY, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.y;
    if (Math.abs(dy) > 70) {
      d.moved = true;
      d.y = e.clientY;
      go(activeRef.current + (dy < 0 ? 1 : -1));
    }
  };
  const onPointerUp = () => {
    setTimeout(() => (drag.current = null), 0);
  };

  const it = items[active];
  const cue = nav.find((n) => n.id === "work")!;
  const Heading = variant === "page" ? "h1" : "h2";

  return (
    <section
      ref={stage}
      id={variant === "section" ? "reel" : undefined}
      className="reel"
      data-variant={variant}
      aria-labelledby={`reel-title-${variant}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      <div className="reel-head">
        <div className="flex items-center gap-3">
          <span className="label border border-seam-strong px-1.5 py-0.5 text-chrome">{cue.cue}</span>
          <Heading id={`reel-title-${variant}`} className="label text-steel">
            {work.plain} · <span className="text-silver">{work.title}</span>
          </Heading>
        </div>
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
                    if (drag.current?.moved) {
                      e.preventDefault();
                      return;
                    }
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
                  <span className="reel-overlay" aria-hidden="true">
                    <span className="safe safe-action" />
                    <span className="safe safe-title" />
                    <span className="label reel-src">
                      {work.source} {pad(i + 1)}: {item.name}
                    </span>
                    {i === active ? <CardClock className="label reel-tc" /> : null}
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
              {it.link.kind === "live" ? `${work.links.live} ${it.link.label}` : work.links[it.link.kind]}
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
    </section>
  );
}
