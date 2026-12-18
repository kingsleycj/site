"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import { work } from "@/content/ui";
import type { ReelItem } from "@/lib/media";
import { srcSet } from "@/lib/frame";
import { slabs as shape, viewOrigin } from "@/lib/views";
import { setTake } from "@/lib/board/take";
import { prefersReducedMotion } from "@/lib/motion";
import { cssVar, rgb } from "@/lib/gl";
import type { Volume } from "@/lib/gl/volume";
import { StatusDot } from "@/components/ui/Status";
import { Plate } from "@/components/reel/Feed";
import { ViewHead } from "./ViewHead";
import type { ViewProps } from "./WorkViews";

/** One product's stretch of scroll, as a share of the viewport: the same as the reel, so switching keeps your place. */
const SEGMENT = 0.7;
const topBar = () => (window.innerWidth >= 1200 ? 0 : 56);
const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

const QUERIES = ["(prefers-reduced-motion: reduce)", "(forced-colors: active)", "(max-width: 767px)"];
const subscribe = (cb: () => void) => {
  const lists = QUERIES.map((q) => matchMedia(q));
  lists.forEach((l) => l.addEventListener("change", cb));
  return () => lists.forEach((l) => l.removeEventListener("change", cb));
};

/** WebGL2, motion welcome, and a device that isn't asking us to hold back (four cores, no data saver). */
function glWelcome(): boolean {
  if (typeof window === "undefined") return false;
  if (matchMedia(QUERIES[0]).matches || matchMedia(QUERIES[1]).matches) return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return false;
  if ((nav.hardwareConcurrency || 8) < 4) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 2) return false;
  return typeof WebGL2RenderingContext !== "undefined";
}

let scene: Promise<typeof import("@/lib/gl/volume")> | null = null;
let failed = false;

/**
 * Runs before the view mounts, so the set draws on its first frame. Loads the WebGL scene only when
 * it will be used, and reports whether the view is the pinned set (true) or the static staircase.
 */
export async function prepare(): Promise<() => boolean> {
  if (glWelcome()) {
    scene ??= import("@/lib/gl/volume");
    try {
      await scene;
    } catch {
      failed = true;
    }
  }
  return () => glWelcome() && !failed;
}

/**
 * Volumetric: every product as a thick slab in a dark studio, alternating either side of a centre
 * line and fading in out of the haze. The page scrolls natively through a tall section with the
 * stage pinned, exactly like the reel; the camera follows with a critically damped smooth-damp.
 * An index strip of real buttons, labels in the DOM, a live region, and a list for screen readers.
 * Reduced motion, no WebGL2 or a weak device get a static CSS-3D staircase with the same strip.
 */
export function Volumetric(props: ViewProps) {
  const [lost, setLost] = useState(false);
  const gl = useSyncExternalStore(subscribe, () => glWelcome() && !failed && !lost, () => false);
  const narrow = useSyncExternalStore(subscribe, () => matchMedia(QUERIES[2]).matches, () => false);
  return gl ? <Studio key={narrow ? "narrow" : "wide"} {...props} narrow={narrow} onLost={() => setLost(true)} /> : <Stairs {...props} />;
}

function useOpen(view: "volumetric") {
  const router = useRouter();
  return useCallback(
    (item: ReelItem, rect: { x: number; y: number; width: number; height: number } | null, src?: string) => {
      if (rect) setTake({ slug: item.slug, rect, src, at: performance.now() }, viewOrigin(view, item.slug));
      router.push(`/work/${item.slug}`, { scroll: false });
    },
    [router, view],
  );
}

// ---------------- The set (WebGL) ----------------

function Studio({ items, switcher, frozen, narrow, onLost }: ViewProps & { narrow: boolean; onLost: () => void }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const vol = useRef<Volume | null>(null);
  const top = useRef(0);
  const frozenRef = useRef(frozen);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const open = useOpen("volumetric");
  const n = items.length;

  const segment = () => window.innerHeight * SEGMENT;
  const progress = () => (window.scrollY + topBar() - top.current) / segment();
  const offsetFor = useCallback((i: number) => top.current - topBar() + i * segment(), []);
  const go = useCallback(
    (i: number) => {
      const next = Math.max(0, Math.min(n - 1, i));
      window.scrollTo({ top: offsetFor(next), behavior: prefersReducedMotion() ? "auto" : "smooth" });
    },
    [n, offsetFor],
  );

  const openAt = useCallback(
    (i: number) => {
      const v = vol.current;
      const r = v?.rect(i);
      const c = canvas.current?.getBoundingClientRect();
      open(items[i], r && c ? { x: c.left + r.x, y: c.top + r.y, width: r.width, height: r.height } : null, v?.faceSrc(i));
    },
    [items, open],
  );

  // The scene.
  useEffect(() => {
    const el = canvas.current;
    const sec = section.current;
    if (!el || !sec || !scene) return;
    let cancelled = false;
    let ro: ResizeObserver | null = null;
    let io: IntersectionObserver | null = null;
    let mo: MutationObserver | null = null;
    const last = new Float32Array(n * 3).fill(-1);
    scene.then(({ createVolume }) => {
      if (cancelled) return;
      const list = shape(items, narrow).map(({ item, pose, face }) => ({
        slug: item.slug,
        pose,
        srcs: face.kind === "frame" ? face.frame.srcs : undefined,
        aspect: face.kind === "frame" ? face.frame.width / face.frame.height : 1.6,
        video: face.kind === "frame" ? face.video : undefined,
        plate: face.kind === "plate" ? { name: item.name, sector: item.sector, lines: item.plate ?? [] } : undefined,
      }));
      let v: Volume | null = null;
      try {
        v = createVolume(el, list, {
          onActive(i) {
            activeRef.current = i;
            setActive(i);
          },
          onProject(a) {
            for (let i = 0; i < n; i++) {
              const node = labels.current[i];
              if (!node) continue;
              const x = Math.round(a[i * 3] * 2) / 2;
              const y = Math.round(a[i * 3 + 1] * 2) / 2;
              const o = Math.round(a[i * 3 + 2] * 100) / 100;
              if (x !== last[i * 3] || y !== last[i * 3 + 1]) node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
              if (o !== last[i * 3 + 2]) node.style.opacity = String(o);
              last[i * 3] = x;
              last[i * 3 + 1] = y;
              last[i * 3 + 2] = o;
            }
          },
          onLost,
        }, { narrow, haze: rgb(cssVar("--void")), base: rgb(cssVar("--carbon")) });
      } catch {
        // Shaders that won't compile here never will: the staircase for the rest of the visit.
        failed = true;
      }
      if (!v) {
        onLost();
        return;
      }
      vol.current = v;
      const measure = () => {
        top.current = sec.getBoundingClientRect().top + window.scrollY;
        // Keep the vanishing point clear of the index strip: beside it from 1200px, above it below.
        const wide = window.innerWidth >= 1200;
        v.resize(el.clientWidth, el.clientHeight, { x: wide ? -76 : 0, y: wide ? 0 : narrow ? 56 : -44 });
      };
      measure();
      // Back from the board at /work?view=volumetric#slug: land on that product.
      const slug = decodeURIComponent(location.hash.slice(1));
      const at = items.findIndex((it) => it.slug === slug);
      if (at >= 0 && !frozenRef.current) window.scrollTo({ top: offsetFor(at), behavior: "instant" });
      v.setTarget(at >= 0 ? at : progress(), true);
      ro = new ResizeObserver(measure);
      ro.observe(sec);
      ro.observe(el);
      io = new IntersectionObserver(([e]) => v.setVisible(e.isIntersecting));
      io.observe(sec);
      mo = new MutationObserver(() => v.setHaze(rgb(cssVar("--void"))));
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    });
    return () => {
      cancelled = true;
      ro?.disconnect();
      io?.disconnect();
      mo?.disconnect();
      vol.current?.destroy();
      vol.current = null;
    };
    // The scene is built once per layout; items never change on this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrow]);

  // Native scroll is the source of truth: progress through the section sets the camera's target.
  useEffect(() => {
    frozenRef.current = frozen;
    if (frozen) {
      vol.current?.exit();
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      vol.current?.setTarget(progress());
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frozen]);

  // Pointer: a slow drift with a fine pointer, and the hover wipe on whatever screen is under it.
  useEffect(() => {
    const st = stage.current;
    const el = canvas.current;
    if (!st || !el || frozen) return;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onMove = (e: PointerEvent) => {
      const v = vol.current;
      if (!v) return;
      const r = el.getBoundingClientRect();
      if (fine && !narrow) v.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
      if (e.pointerType !== "mouse") return;
      const hit = e.target === el ? v.hover(e.clientX - r.left, e.clientY - r.top) : -1;
      if (hit < 0) v.unhover();
      if (hit >= 0) el.dataset.cursor = "open";
      else delete el.dataset.cursor;
    };
    const onLeave = () => {
      vol.current?.unhover();
      vol.current?.setPointer(0, 0);
      delete el.dataset.cursor;
    };
    st.addEventListener("pointermove", onMove, { passive: true });
    st.addEventListener("pointerleave", onLeave);
    return () => {
      st.removeEventListener("pointermove", onMove);
      st.removeEventListener("pointerleave", onLeave);
    };
  }, [frozen, narrow]);

  const onCanvasClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const v = vol.current;
    if (!v || frozen) return;
    const r = e.currentTarget.getBoundingClientRect();
    const hit = v.hover(e.clientX - r.left, e.clientY - r.top);
    if (hit >= 0) openAt(hit);
  };

  // Keys while the set holds the screen: ↑/↓ and 1–9 move, Enter opens the product in front.
  useEffect(() => {
    if (frozen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || document.querySelector("dialog[open]")) return;
      const into = window.scrollY + topBar() - top.current;
      const pinned = into >= -2 && into <= (n - 1) * segment() + 2;
      if (!pinned && !stage.current?.contains(document.activeElement)) return;
      const i = activeRef.current;
      if (e.key === "ArrowDown" && i < n - 1) {
        e.preventDefault();
        go(i + 1);
      } else if (e.key === "ArrowUp" && i > 0) {
        e.preventDefault();
        go(i - 1);
      } else if (/^[1-9]$/.test(e.key) && +e.key <= n) go(+e.key - 1);
      else if (e.key === "Enter" && !(document.activeElement instanceof HTMLAnchorElement) && !(document.activeElement instanceof HTMLButtonElement)) openAt(i);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [frozen, go, n, openAt]);

  const it = items[active];
  return (
    <section ref={section} className="vol" data-mode="gl" aria-labelledby="vol-title" style={{ "--n": n } as CSSProperties}>
      <div ref={stage} className="vol-stage">
        <canvas ref={canvas} className="vol-canvas" aria-hidden="true" onClick={onCanvasClick} />
        <ViewHead view="volumetric" switcher={switcher} id="vol-title" />
        <div className="vol-labels" aria-hidden="true">
          {items.map((item, i) => (
            <div
              key={item.slug}
              ref={(el) => {
                labels.current[i] = el;
              }}
              className="vol-label"
              data-active={i === active || undefined}
            >
              <span className="vol-label-name">{item.name}</span>
              <span className="label flex items-center gap-2 text-silver">
                <StatusDot kind={item.status.kind} />
                {item.status.label}
              </span>
            </div>
          ))}
        </div>
        <Strip items={items} active={active} onFocusItem={go} onPick={(i, keyboard) => (keyboard || i === activeRef.current ? openAt(i) : go(i))} />
        <p className="sr-only" aria-live="polite">
          {work.volume.now}: {it.name}. {it.status.label}.
        </p>
      </div>
      <Mirror items={items} />
    </section>
  );
}

// ---------------- The staircase (no WebGL, reduced motion) ----------------

function Stairs({ items, switcher, frozen }: ViewProps) {
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const open = useOpen("volumetric");
  const cards = useMemo(() => shape(items, false), [items]);

  // The step nearest the middle of the screen is the active one.
  useEffect(() => {
    const ol = list.current;
    if (!ol || frozen) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            const i = Number((e.target as HTMLElement).dataset.i);
            activeRef.current = i;
            setActive(i);
          }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    ol.querySelectorAll(":scope > li").forEach((li) => io.observe(li));
    const slug = decodeURIComponent(location.hash.slice(1));
    if (slug) document.getElementById(`stair-${slug}`)?.scrollIntoView({ block: "center", behavior: "instant" });
    return () => io.disconnect();
  }, [frozen]);

  const stepEl = (i: number) => list.current?.querySelectorAll<HTMLElement>(":scope > li")[i];
  const go = (i: number) => stepEl(i)?.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  const openAt = (i: number) => {
    const face = stepEl(i)?.querySelector<HTMLElement>(".stair-face");
    const r = face?.getBoundingClientRect();
    open(items[i], r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null, face?.querySelector("img")?.currentSrc);
  };

  const it = items[active];
  return (
    <section className="vol" data-mode="stairs" aria-labelledby="vol-title">
      <ViewHead view="volumetric" switcher={switcher} id="vol-title" />
      <ol ref={list} className="stairs">
        {cards.map(({ item, face }, i) => (
          <li key={item.slug} id={`stair-${item.slug}`} data-i={i} data-side={i % 2 ? "r" : "l"} style={{ "--i": i } as CSSProperties}>
            <a
              href={`/work/${item.slug}`}
              className="stair"
              data-cursor="open"
              data-kind={item.status.kind}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                openAt(i);
              }}
            >
              <span className="stair-slab">
                <span className="stair-face">
                  {face.kind === "frame" ? (
                    // eslint-disable-next-line @next/next/no-img-element -- pre-generated variants with srcset
                    <img src={face.frame.srcs[face.frame.srcs.length - 1].src} srcSet={srcSet(face.frame)} sizes="(min-width: 900px) 52vw, 80vw" alt="" width={face.frame.width} height={face.frame.height} loading={i < 2 ? "eager" : "lazy"} decoding="async" />
                  ) : (
                    <Plate item={item} />
                  )}
                </span>
              </span>
              <span className="vol-label stair-label">
                <span className="vol-label-name">{item.name}</span>
                <span className="label flex items-center gap-2 text-silver">
                  <StatusDot kind={item.status.kind} />
                  {item.status.label}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ol>
      <Strip items={items} active={active} onFocusItem={() => {}} onPick={(i, keyboard) => (keyboard || i === activeRef.current ? openAt(i) : go(i))} />
      <p className="sr-only" aria-live="polite">
        {work.volume.now}: {it.name}. {it.status.label}.
      </p>
    </section>
  );
}

// ---------------- Shared ----------------

/**
 * The index: a thumbnail per product as a real button. A click flies to it (or opens it once it's in
 * front); Enter always opens. Focus flies there too, so Tab walks the set.
 */
function Strip({ items, active, onPick, onFocusItem }: { items: ReelItem[]; active: number; onPick: (i: number, keyboard: boolean) => void; onFocusItem: (i: number) => void }) {
  return (
    <nav className="vol-strip" aria-label={work.volume.strip}>
      <ol>
        {items.map((item, i) => {
          const f = item.feed[0];
          return (
            <li key={item.slug}>
              <button
                type="button"
                className="vol-thumb"
                aria-current={i === active || undefined}
                aria-label={`${item.name}. ${item.status.label}`}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && onFocusItem(i)}
                onClick={(e) => onPick(i, e.detail === 0)}
              >
                {f ? (
                  // eslint-disable-next-line @next/next/no-img-element -- the smallest pre-generated variant
                  <img src={f.srcs[0].src} alt="" width={f.srcs[0].w} height={Math.round((f.srcs[0].w * f.height) / f.width)} loading="eager" decoding="async" draggable={false} />
                ) : (
                  <span className="vol-thumb-plate">{item.name}</span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Every product with a link to its board, for screen readers. */
function Mirror({ items }: { items: ReelItem[] }) {
  return (
    <div className="sr-only">
      <h2>{work.volume.every}</h2>
      <ul>
        {items.map((item) => (
          <li key={item.slug}>
            <a href={`/work/${item.slug}`} tabIndex={-1}>
              {item.name}. {item.status.label}. {item.line}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
