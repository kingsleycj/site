"use client";

import { useCallback, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Reel } from "@/components/reel/Reel";
import type { ReelItem } from "@/lib/media";
import { FLAT_SIZES, pickView, viewSearch, VIEW_KEY, VIEWS, type View } from "@/lib/views";
import { srcSet } from "@/lib/frame";
import { FRAME, prefersReducedMotion } from "@/lib/motion";
import { ViewSwitch } from "./ViewSwitch";

/** What Flat and Volumetric receive. Both load on demand; neither is in /work's first bundle. */
export interface ViewProps {
  items: ReelItem[];
  /** The view switch, for the view's own head. */
  switcher: ReactNode;
  /** True while the view is leaving: hold still, ignore scroll and keys. */
  frozen: boolean;
  /** True while the view is arriving: play the entrance. */
  entering: boolean;
}

type Lazy = Exclude<View, "reel">;
type Loaded = { Component: ComponentType<ViewProps>; pinned: () => boolean };
const cache: Partial<Record<Lazy, Loaded>> = {};
const pending: Partial<Record<Lazy, Promise<Loaded>>> = {};
const importers: Record<Lazy, () => Promise<Loaded>> = {
  flat: () => import("./Flat").then((m) => ({ Component: m.Flat, pinned: () => false })),
  volumetric: () => import("./Volumetric").then(async (m) => ({ Component: m.Volumetric, pinned: await m.prepare() })),
};
function load(v: Lazy): Promise<Loaded> {
  pending[v] ??= importers[v]().then(
    (l) => (cache[v] = l),
    (e) => {
      delete pending[v];
      throw e;
    },
  );
  return pending[v];
}

// The head script marks a cold /work?view=flat (or a remembered choice) on <html> before the first
// paint. Fetch that view's code as soon as this module runs, alongside hydration, not after it;
// the layout effect below picks up the same promise.
if (typeof document !== "undefined") {
  const early = document.documentElement.getAttribute("data-work-view");
  if (early === "flat" || early === "volumetric") load(early).catch(() => {});
}

/** The reel's 3D layout (pinned, one 70dvh stretch per product), as in Reel.tsx. */
const Q3D = "(hover: hover) and (pointer: fine) and (min-width: 768px) and (prefers-reduced-motion: no-preference)";
const topBar = () => (window.innerWidth >= 1200 ? 0 : 56);
const forced = () => matchMedia("(forced-colors: active)").matches;

/**
 * /work's three views of the same items. The server always renders the reel, so the page stays
 * prerendered; the URL (`?view=`) and the remembered choice are read after mount. Changing view is
 * one 16f transition: the outgoing view holds its place and exits, the incoming one arrives from
 * alternating lanes, text last. The incoming view's code is loaded before the swap, so nothing
 * shifts after the click and nothing waits on a spinner.
 */
export function WorkViews({ items }: { items: ReelItem[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>("reel");
  const [selected, setSelected] = useState<View>("reel");
  const [leaving, setLeaving] = useState<View | null>(null);
  const [entering, setEntering] = useState(false);
  const viewRef = useRef<View>("reel");
  const want = useRef<View>("reel");
  const after = useRef<null | { scroll: "keep" | "top"; focus: boolean; settle?: boolean }>(null);
  const timer = useRef(0);

  /** Shows the views again once the chosen one is in place (they're held hidden until then). */
  const settle = useCallback(() => {
    root.current?.removeAttribute("data-hold");
    document.documentElement.removeAttribute("data-work-view");
  }, []);

  // The URL first, then what was remembered. Decided before the first paint after hydration.
  useLayoutEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(VIEW_KEY);
    } catch {}
    const fromUrl = new URLSearchParams(location.search).get("view");
    const initial = pickView(fromUrl, stored, { forcedColors: forced() });
    if (fromUrl !== null && initial !== fromUrl) window.history.replaceState(null, "", `/work${viewSearch(initial)}${location.hash}`);
    // This runs again when Next shows the page after hiding it (it keeps pages you leave, state
    // and all). Already showing the right view: nothing to hold or swap, and holding would wait
    // for a re-render that never comes.
    want.current = initial;
    if (initial === viewRef.current) {
      if (initial !== "reel" && fromUrl !== initial) window.history.replaceState(null, "", `/work${viewSearch(initial)}${location.hash}`);
      return settle();
    }
    root.current?.setAttribute("data-hold", "");
    // Start the first screens now, alongside the view's code, rather than after it.
    if (initial !== "reel") {
      for (const it of items.slice(0, initial === "flat" ? 2 : 3)) {
        const f = it.feed[0];
        if (!f) continue;
        const img = new Image();
        if (initial === "flat") {
          img.sizes = FLAT_SIZES;
          img.srcset = srcSet(f);
        } else img.src = f.srcs[0].src;
      }
    }
    (initial === "reel" ? Promise.resolve() : load(initial)).then(
      () => {
        if (want.current !== initial) return settle();
        viewRef.current = initial;
        after.current = { scroll: "keep", focus: false, settle: true };
        setSelected(initial);
        setView(initial);
        if (fromUrl !== initial) window.history.replaceState(null, "", `/work${viewSearch(initial)}${location.hash}`);
      },
      () => {
        want.current = "reel";
        settle();
      },
    );
  }, [items, settle]);

  const switchTo = useCallback(async (next: View) => {
    if (next === "volumetric" && forced()) next = "flat";
    want.current = next;
    setSelected(next);
    if (next === viewRef.current) return;
    const focus = !!root.current?.querySelector("[data-view-switch]")?.contains(document.activeElement);
    if (next !== "reel") {
      try {
        await load(next);
      } catch {
        if (want.current === next) setSelected(viewRef.current);
        return;
      }
    }
    if (want.current !== next) return;
    const from = viewRef.current;
    const pinned = (v: View) => (v === "reel" ? matchMedia(Q3D).matches : v === "volumetric" ? !!cache.volumetric?.pinned() : false);
    // Between the two pinned views each product sits at the same depth of scroll, so stay put.
    after.current = { scroll: pinned(from) && pinned(next) ? "keep" : "top", focus };
    const still = prefersReducedMotion();
    viewRef.current = next;
    setView(next);
    setLeaving(still ? null : from);
    setEntering(!still);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {}
    window.history.replaceState(null, "", `/work${viewSearch(next)}`);
    window.clearTimeout(timer.current);
    if (!still) {
      // 16f for the move, 1f of stagger per item, then the text's 8f. Never cleared on cleanup: if
      // the page is hidden mid-swap, the swap still has to finish.
      timer.current = window.setTimeout(() => {
        setLeaving(null);
        setEntering(false);
      }, (16 + 8 + items.length) * FRAME);
    }
  }, [items.length]);

  // After a swap: land at the top of the new view (unless both are pinned) and keep focus on the switch.
  useLayoutEffect(() => {
    const a = after.current;
    if (!a) return;
    after.current = null;
    if (a.settle) settle();
    const el = root.current;
    if (!el) return;
    if (a.scroll === "top") {
      const top = el.getBoundingClientRect().top + window.scrollY - topBar();
      if (Math.abs(window.scrollY - top) > 1) window.scrollTo({ top, behavior: "instant" });
    }
    if (a.focus) el.querySelector<HTMLInputElement>(".views-slot:not([data-leaving]) [data-view-switch] input:checked")?.focus({ preventScroll: true });
  }, [settle, view]);

  const prefetch = useCallback((v: View) => {
    if (v !== "reel" && !(v === "volumetric" && forced())) load(v).catch(() => {});
  }, []);

  const render = (v: View, out: boolean) => {
    const switcher = <ViewSwitch view={selected} onChange={switchTo} onIntent={prefetch} />;
    if (v === "reel") return <Reel items={items} variant="page" extra={switcher} frozen={out} />;
    const C = cache[v]?.Component;
    return C ? <C items={items} switcher={switcher} frozen={out} entering={!out && entering} /> : null;
  };

  return (
    <div ref={root} className="views" data-view={view}>
      {VIEWS.filter((v) => v === view || v === leaving).map((v) => {
        const out = v === leaving && v !== view;
        return (
          <div
            key={v}
            className="views-slot"
            data-slot={v}
            data-leaving={out || undefined}
            data-entering={(!out && entering) || undefined}
            inert={out || undefined}
            aria-hidden={out || undefined}
          >
            {render(v, out)}
          </div>
        );
      })}
    </div>
  );
}
