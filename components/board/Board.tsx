"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { board as copy, ui } from "@/content/ui";
import type { BoardData } from "@/lib/media";
import { CLUSTER_GAP, layoutWorld, nearestCluster, wrap, type Block, type ClusterBox, type Tile } from "@/lib/board/layout";
import { boardOrigin, consumeTake } from "@/lib/board/take";
import { canUseGL, cssVar, dpr as getDpr, onFrame, rgb, wake } from "@/lib/gl";
import type { BoardRenderer, DrawTile } from "@/lib/gl/board";
import { damp, dolly, FRAME } from "@/lib/motion";
import { take as takeSound, tick } from "@/lib/sound";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";
import { StatusDot } from "@/components/ui/Status";
import { CardClock } from "@/components/reel/CardClock";
import { BoardList } from "./BoardList";
import { Minimap, type MinimapHandle } from "./Minimap";

const Z_MAX = 2.4;
/** Zoomed out past about 0.4, the world tilts up like a lit table of contact sheets. */
const TILT_MAX = (35 * Math.PI) / 180;
const TILT_FLIGHT = (14 * Math.PI) / 180;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const blockKey = (b: Block) => (b.kind === "plate" ? `plate:${b.slug}` : `card:${b.slug}:${b.card?.name ?? ""}`);
const mod = (a: number, n: number) => ((a % n) + n) % n;

type Cam = { x: number; y: number; z: number };

/**
 * One board holding every product. It opens centred on the product you clicked; drag it around,
 * zoom out to see everything, fly between clusters. WebGL draws the tiles; a DOM layer above holds
 * the plates and a focusable button per tile, so the keyboard and screen readers get everything.
 * Reduced motion, no WebGL2, or "List view" swap in a plain scrolling grid.
 */
export function Board({ data, initial, stories }: { data: BoardData; initial: string; stories: Record<string, ReactNode> }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const minimap = useRef<MinimapHandle>(null);
  const world = useMemo(() => layoutWorld(data.clusters), [data]);
  const byslug = useMemo(() => new Map(world.clusters.map((c) => [c.slug, c])), [world]);

  const [mode, setMode] = useState<"pending" | "gl" | "list">("pending");
  const [hasGL, setHasGL] = useState(false);
  const [current, setCurrent] = useState(initial);
  const [info, setInfo] = useState(false);
  const [zoomPct, setZoomPct] = useState(100);
  const [closing, setClosing] = useState(false);

  const cam = useRef<Cam>({ x: 0, y: 0, z: 1 });
  const vel = useRef({ x: 0, y: 0 });
  const flight = useRef<null | { from: Cam; to: Cam; start: number; dur: number; arc: number }>(null);
  // The tilt (radians) and how lit the table is (0..1).
  const tilt = useRef(0);
  const lit = useRef(0);
  const arcNow = useRef(0);
  const bulge = useRef(0.026);
  const renderer = useRef<BoardRenderer | null>(null);
  const domEls = useRef(new Map<string, HTMLElement>());
  const delays = useRef(new Map<string, number>());
  const mountedAt = useRef(0);
  const currentRef = useRef(initial);
  const infoRef = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<null | { x: number; y: number; t: number; moved: number; type: string; samples: { x: number; y: number; t: number }[]; pinch?: { d: number; mx: number; my: number } }>(null);
  const shownZoom = useRef(0);
  const ghost = useRef<HTMLImageElement>(null);

  const meta = data.meta[current];
  const size = () => ({ vw: window.innerWidth, vh: window.innerHeight });
  /** Perspective distance for the tilted world, shared by the shader and the DOM layer. */
  const persp = () => 1.15 * Math.max(700, window.innerHeight);
  /** Screen point → flat offset from the screen centre, undoing the tilt (identity when flat). */
  const unproject = useCallback((sx: number, sy: number) => {
    const { vw, vh } = size();
    const x0 = sx - vw / 2;
    const y0 = sy - vh / 2;
    const th = tilt.current;
    if (th < 1e-4) return { x: x0, y: y0 };
    const P = persp();
    const cos = Math.cos(th);
    const sin = Math.sin(th);
    const y = (y0 * P) / Math.max(P * 0.05, P * cos + y0 * sin);
    return { x: (x0 * (P - y * sin)) / P, y };
  }, []);
  const homeZoom = useCallback(() => {
    const { vw } = size();
    return Math.min(1.4, (vw * (vw < 768 ? 0.9 : 0.56)) / (2 * 400 + 12));
  }, []);
  const fitZoom = useCallback(() => {
    const { vw, vh } = size();
    // Tilted, the far rows recede and the near ones come forward, so the table can sit closer.
    return Math.min(vw / world.w, vh / world.h) * 1.22;
  }, [world]);
  const zMin = useCallback(() => fitZoom() * 0.9, [fitZoom]);

  // ---------------- Mode and mounting ----------------

  // Next keeps a page alive after you leave it (hidden by React's <Activity>, DOM and state kept)
  // instead of unmounting it. A dialog opened with showModal() doesn't close when it's hidden, so
  // the board would stay open in the top layer on the page you went back to: the document locked
  // by `html:has(dialog.board[open])` and everything behind the modal inert, until a reload. Close
  // it whenever the board is hidden, and forget the closing fade and the info sheet, so coming
  // back to this project opens a fresh board rather than an invisible one.
  useLayoutEffect(() => {
    const d = dialog.current;
    return () => {
      if (d?.open) d.close();
      setClosing(false);
      setInfo(false);
      infoRef.current = false;
    };
  }, []);

  useEffect(() => {
    dialog.current?.showModal();
    dialog.current?.focus(); // the dialog itself, not the first tile button
    mountedAt.current = performance.now();
    const wantList = new URLSearchParams(location.search).get("view") === "list";
    const c = byslug.get(initial) ?? world.clusters[0];
    cam.current = { x: c.cx, y: c.cy, z: homeZoom() };
    let cancelled = false;
    if (!canUseGL()) {
      requestAnimationFrame(() => !cancelled && setMode("list"));
      return () => {
        cancelled = true;
      };
    }
    import("@/lib/gl/board").then(({ createBoardRenderer }) => {
      if (cancelled || !canvas.current) return;
      let r: BoardRenderer | null = null;
      try {
        r = createBoardRenderer(canvas.current, wake);
      } catch {
        r = null; // the list view is the board without WebGL
      }
      renderer.current = r;
      setHasGL(!!r);
      setMode(r && !wantList ? "gl" : "list");
    });
    return () => {
      cancelled = true;
      renderer.current?.destroy();
      renderer.current = null;
    };
  }, [byslug, homeZoom, initial, world]);

  // ---------------- Navigation helpers ----------------

  const announce = useCallback(
    (slug: string, how: "push" | "replace" | "none") => {
      if (slug === currentRef.current) return;
      currentRef.current = slug;
      setCurrent(slug);
      tick();
      const url = `/work/${slug}${mode === "list" ? "?view=list" : ""}`;
      if (how === "push") window.history.pushState(null, "", url);
      else if (how === "replace") window.history.replaceState(null, "", url);
    },
    [mode],
  );

  const flyTo = useCallback(
    (to: Cam, frames = 28) => {
      const from = { ...cam.current };
      const target = {
        x: from.x + wrap(to.x - from.x, world.w),
        y: from.y + wrap(to.y - from.y, world.h),
        z: Math.max(zMin(), Math.min(Z_MAX, to.z)),
      };
      vel.current = { x: 0, y: 0 };
      // Long flights arc: the camera rises mid-flight and settles.
      const { vw } = size();
      const travel = Math.hypot(target.x - from.x, target.y - from.y) * Math.min(from.z, target.z);
      const arc = Math.min(1, Math.max(0, (travel - vw * 0.5) / (vw * 1.2)));
      flight.current = { from, to: target, start: performance.now(), dur: frames * FRAME, arc };
      wake();
    },
    [world, zMin],
  );

  const flyToCluster = useCallback(
    (c: ClusterBox, how: "push" | "replace" = "push") => {
      const z = cam.current.z < 0.45 ? homeZoom() : Math.max(cam.current.z, homeZoom() * 0.8);
      flyTo({ x: c.cx, y: c.cy, z });
      announce(c.slug, how);
    },
    [announce, flyTo, homeZoom],
  );

  const step = useCallback(
    (dir: 1 | -1) => {
      const i = world.clusters.findIndex((c) => c.slug === currentRef.current);
      flyToCluster(world.clusters[mod(i + dir, world.clusters.length)]);
    },
    [flyToCluster, world],
  );

  const zoomBy = useCallback(
    (k: number) => {
      const c = cam.current;
      flyTo({ x: c.x, y: c.y, z: c.z * k }, 8);
    },
    [flyTo],
  );

  const fitAll = useCallback(() => flyTo({ x: world.w / 2 - CLUSTER_GAP / 2, y: world.h / 2 + 80, z: fitZoom() }, 24), [fitZoom, flyTo, world]);

  const tileToOneToOne = useCallback(
    (t: Tile) => {
      const native = t.frame.srcs[t.frame.srcs.length - 1].w / getDpr();
      flyTo({ x: t.x + t.w / 2, y: t.y + t.h / 2, z: Math.min(Z_MAX, native / t.w) }, 24);
    },
    [flyTo],
  );

  const tileFit = useCallback(
    (t: Tile) => {
      const { vw, vh } = size();
      flyTo({ x: t.x + t.w / 2, y: t.y + t.h / 2, z: Math.min(vw / t.w, vh / t.h) * 0.86 }, 20);
    },
    [flyTo],
  );

  const close = useCallback(() => {
    if (closing) return;
    setClosing(true);
    const origin = boardOrigin();
    const base = origin.split("#")[0] || "/work";
    window.setTimeout(() => router.push(`${base}#${currentRef.current}`, { scroll: false }), 8 * FRAME);
  }, [closing, router]);

  const toggleInfo = useCallback((v?: boolean) => {
    setInfo((cur) => {
      const next = v ?? !cur;
      infoRef.current = next;
      return next;
    });
    wake();
  }, []);

  const toggleList = useCallback(() => {
    setMode((m) => {
      if (m === "list" && !renderer.current) return m; // no WebGL: stay on the list (read in an event, not in render)
      const next = m === "list" ? "gl" : "list";
      window.history.replaceState(null, "", `/work/${currentRef.current}${next === "list" ? "?view=list" : ""}`);
      return next;
    });
    wake();
  }, []);

  // ---------------- Hit testing ----------------

  const toWorld = useCallback(
    (sx: number, sy: number) => {
      const c = cam.current;
      const u = unproject(sx, sy);
      return { x: c.x + u.x / c.z, y: c.y + u.y / c.z };
    },
    [unproject],
  );
  const tileAt = useCallback(
    (sx: number, sy: number) => {
      const p = toWorld(sx, sy);
      return world.tiles.find((t) => {
        const dx = wrap(p.x - t.x, world.w);
        const dy = wrap(p.y - t.y, world.h);
        return dx >= 0 && dx <= t.w && dy >= 0 && dy <= t.h;
      });
    },
    [toWorld, world],
  );
  const plateAt = useCallback(
    (sx: number, sy: number) => {
      for (const b of world.blocks) {
        if (b.kind !== "plate") continue;
        const el = domEls.current.get(`plate:${b.slug}`);
        const r = el?.getBoundingClientRect();
        if (r && sx >= r.left && sx <= r.right && sy >= r.top && sy <= r.bottom) return b.slug;
      }
      return null;
    },
    [world],
  );

  // ---------------- The frame ----------------

  useEffect(() => {
    if (mode !== "gl") return;
    const base = () => rgb(cssVar("--carbon"));
    let baseColor = base();
    const obs = new MutationObserver(() => {
      baseColor = base();
      wake();
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const anchorTile = world.tiles.find((t) => t.anchor && t.slug === initial);
    const ripple = (t: Tile) => {
      let d = delays.current.get(t.id);
      if (d === undefined) {
        if (performance.now() - mountedAt.current < 1500 && anchorTile) {
          const dx = wrap(t.x - anchorTile.x, world.w);
          const dy = wrap(t.y - anchorTile.y, world.h);
          d = t === anchorTile ? 16 * FRAME : Math.min(900, 120 + Math.hypot(dx, dy) * 0.22);
        } else d = 0;
        delays.current.set(t.id, d);
      }
      return d;
    };

    const frame = (now: number, dt: number) => {
      const { vw, vh } = size();
      const c = cam.current;
      const v = vel.current;
      let moving = false;
      const f = flight.current;
      if (f) {
        const t = Math.min(1, (now - f.start) / f.dur);
        const e = dolly(t);
        const arc = f.arc * Math.sin(Math.PI * e);
        arcNow.current = arc;
        c.x = f.from.x + (f.to.x - f.from.x) * e;
        c.y = f.from.y + (f.to.y - f.from.y) * e;
        c.z = Math.exp(Math.log(f.from.z) + (Math.log(f.to.z) - Math.log(f.from.z)) * e + Math.log(1 - 0.45 * arc));
        if (t >= 1) {
          flight.current = null;
          arcNow.current = 0;
        }
        moving = true;
      } else if (!gesture.current && (Math.abs(v.x) > 2 || Math.abs(v.y) > 2) && !infoRef.current) {
        c.x += (v.x * dt) / 1000;
        c.y += (v.y * dt) / 1000;
        const k = Math.exp(-dt / 325);
        v.x *= k;
        v.y *= k;
        moving = true;
      }
      if (!f) {
        c.x = mod(c.x, world.w);
        c.y = mod(c.y, world.h);
      }

      const speed = Math.hypot(v.x, v.y) * c.z;
      const target = infoRef.current ? 0.012 : 0.026 * (1 - Math.min(1, speed / 1600));
      const nb = bulge.current + (target - bulge.current) * damp(0.12, dt);
      if (Math.abs(nb - bulge.current) > 0.0002) moving = true;
      bulge.current = nb;

      // The tilt follows the zoom (critically damped), plus a lift while a long flight arcs.
      {
        const max = vw < 768 ? TILT_MAX * 0.75 : TILT_MAX;
        const goal = max * smooth(0.42, 0.26, c.z) + TILT_FLIGHT * arcNow.current;
        const nt = tilt.current + (goal - tilt.current) * damp(0.14, dt);
        if (Math.abs(nt - tilt.current) > 1e-4) moving = true;
        tilt.current = Math.abs(nt - goal) < 1e-4 ? goal : nt;
        lit.current = Math.min(1, tilt.current / (TILT_MAX * 0.6));
      }
      const th = tilt.current;
      const P = persp();
      const cos = Math.cos(th);
      const sin = Math.sin(th);
      // What the tilted camera can see, as flat offsets from the screen centre.
      const m = 0.22;
      const unY = (sy: number) => (sy * P) / Math.max(P * 0.05, P * cos + sy * sin);
      const yTop = unY(-vh * (0.5 + m));
      const yBot = unY(vh * (0.5 + m));
      const xHalf = (vw * (0.5 + m) * (P - yTop * sin)) / P;
      const list: (DrawTile & { d: number })[] = [];
      for (const t of world.tiles) {
        const dx = wrap(t.x + t.w / 2 - c.x, world.w);
        const dy = wrap(t.y + t.h / 2 - c.y, world.h);
        const sw = t.w * c.z;
        const sh = t.h * c.z;
        const cx = dx * c.z;
        const cy = dy * c.z;
        if (cx - sw / 2 > xHalf || cx + sw / 2 < -xHalf || cy - sh / 2 > yBot || cy + sh / 2 < yTop) continue;
        const ps = th > 1e-4 ? P / (P - cy * sin) : 1;
        list.push({ id: t.id, x: vw / 2 + cx - sw / 2, y: vh / 2 + cy - sh / 2, w: sw, h: sh, srcs: t.frame.srcs, delay: ripple(t), d: Math.hypot(dx, dy), ps });
      }
      list.sort((a, b) => a.d - b.d);
      const depth = { tilt: th, persp: P, lit: lit.current };
      const animating = renderer.current?.frame(list, { vw, vh, dpr: getDpr(), bulge: bulge.current, dim: infoRef.current ? 0.55 : 0, base: baseColor, depth }) ?? false;
      /** A DOM element at flat offset (x, y) from the centre, lifted off the table by `lift` px. */
      const place = (x: number, y: number, s: number, lift = 0) =>
        th > 1e-4 || lift
          ? `translate(${vw / 2}px, ${vh / 2}px) perspective(${P}px) rotateX(${th}rad) translate3d(${x}px, ${y}px, ${lift}px) scale(${s})`
          : `translate3d(${vw / 2 + x}px, ${vh / 2 + y}px, 0) scale(${s})`;
      const reach = th > 1e-4 ? 1.9 : 1.3;

      // DOM layer: plates, cards and the current cluster's focus buttons follow the camera.
      // Zoomed out, a plate rises above its cluster and grows to the cluster's width so it stays
      // legible without covering the tiles; zoomed in, it sits in the cluster at true size.
      const t = Math.min(1, Math.max(0, (c.z - 0.32) / 0.22));
      const ease = t * t * (3 - 2 * t);
      for (const b of world.blocks) {
        const el = domEls.current.get(blockKey(b));
        if (!el) continue;
        let wx = b.x;
        let wy = b.y;
        let s = c.z;
        if (b.kind === "plate") {
          const box = byslug.get(b.slug)!;
          const above = { x: box.x, y: box.y - (b.h * (box.w / b.w) + 12 / c.z), s: (c.z * box.w) / b.w };
          wx = above.x + (b.x - above.x) * ease;
          wy = above.y + (b.y - above.y) * ease;
          s = above.s + (c.z - above.s) * ease;
        }
        const dx = wrap(wx - c.x, world.w);
        const dy = wrap(wy - c.y, world.h);
        // Plates float above the table when it tilts, so they shift against the tiles as you move.
        el.style.transform = place(dx * c.z, dy * c.z, s, b.kind === "plate" ? 70 * lit.current : 0);
        el.style.visibility = Math.abs(dx * c.z) > vw * reach || Math.abs(dy * c.z) > vh * reach ? "hidden" : "visible";
      }
      for (const t of world.tiles) {
        if (t.slug !== currentRef.current) continue;
        const el = domEls.current.get(`tile:${t.id}`);
        if (!el) continue;
        const dx = wrap(t.x - c.x, world.w);
        const dy = wrap(t.y - c.y, world.h);
        el.style.transform = place(dx * c.z, dy * c.z, 1);
        el.style.width = `${t.w * c.z}px`;
        el.style.height = `${t.h * c.z}px`;
      }

      // Which cluster are we looking at?
      if (!f) {
        const near = nearestCluster(world, c.x, c.y);
        if (near.slug !== currentRef.current) announce(near.slug, "replace");
      }
      minimap.current?.update(c, vw, vh);
      if (Math.abs(c.z - shownZoom.current) > 0.01) {
        shownZoom.current = c.z;
        setZoomPct(Math.round(c.z * 100));
      }
      return moving || animating || !!gesture.current;
    };

    const stop = onFrame(frame);
    const onResize = () => wake();
    window.addEventListener("resize", onResize);
    return () => {
      stop();
      obs.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [announce, byslug, initial, mode, world]);

  // The take: the reel card grows into the anchor tile while the rest dissolves in around it.
  useEffect(() => {
    if (mode !== "gl") return;
    const t = consumeTake(initial);
    const img = ghost.current;
    const anchor = world.tiles.find((x) => x.anchor && x.slug === initial);
    if (!t || !img || !anchor || !t.src) return;
    takeSound();
    const { vw, vh } = size();
    const z = cam.current.z;
    const to = { x: vw / 2 - (anchor.w * z) / 2, y: vh / 2 - (anchor.h * z) / 2, w: anchor.w * z, h: anchor.h * z };
    img.src = t.src;
    img.style.display = "block";
    img.style.left = `${to.x}px`;
    img.style.top = `${to.y}px`;
    img.style.width = `${to.w}px`;
    img.style.height = `${to.h}px`;
    const sx = t.rect.width / to.w;
    const sy = t.rect.height / to.h;
    const a = img.animate(
      [
        { transform: `translate(${t.rect.x - to.x}px, ${t.rect.y - to.y}px) scale(${sx}, ${sy})`, transformOrigin: "0 0" },
        { transform: "translate(0, 0) scale(1, 1)", transformOrigin: "0 0" },
      ],
      { duration: 16 * FRAME, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" },
    );
    a.onfinish = () => {
      img.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 6 * FRAME, delay: 6 * FRAME, fill: "forwards" }).onfinish = () => {
        img.style.display = "none";
      };
    };
  }, [initial, mode, world]);

  // ---------------- Input ----------------

  useEffect(() => {
    const el = surface.current;
    if (!el || mode !== "gl") return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (infoRef.current) return;
      flight.current = null;
      const c = cam.current;
      const k = e.deltaMode === 1 ? 16 : 1;
      if (e.ctrlKey || e.metaKey) {
        const p = toWorld(e.clientX, e.clientY);
        const nz = Math.max(zMin(), Math.min(Z_MAX, c.z * Math.exp(-e.deltaY * k * 0.0025)));
        const u = unproject(e.clientX, e.clientY);
        c.z = nz;
        c.x = p.x - u.x / nz;
        c.y = p.y - u.y / nz;
      } else {
        c.x += (e.deltaX * k) / c.z;
        c.y += (e.deltaY * k) / c.z;
      }
      vel.current = { x: 0, y: 0 };
      wake();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [mode, toWorld, unproject, zMin]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (infoRef.current || e.button > 0) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    flight.current = null;
    vel.current = { x: 0, y: 0 };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { x: 0, y: 0, t: performance.now(), moved: 99, type: "pinch", samples: [], pinch: { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 } };
    } else {
      gesture.current = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, type: e.pointerType, samples: [{ x: e.clientX, y: e.clientY, t: performance.now() }] };
    }
    wake();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g || !pointers.current.has(e.pointerId)) return;
    const prev = pointers.current.get(e.pointerId)!;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const c = cam.current;
    if (g.pinch && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const p = toWorld(g.pinch.mx, g.pinch.my);
      const nz = Math.max(zMin(), Math.min(Z_MAX, (c.z * d) / g.pinch.d));
      const u = unproject(mx, my);
      c.z = nz;
      c.x = p.x - u.x / nz;
      c.y = p.y - u.y / nz;
      g.pinch = { d, mx, my };
    } else {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      // The grabbed point stays under the finger, tilted or not.
      const a = unproject(prev.x, prev.y);
      const b = unproject(e.clientX, e.clientY);
      c.x -= (b.x - a.x) / c.z;
      c.y -= (b.y - a.y) / c.z;
      g.moved += Math.abs(dx) + Math.abs(dy);
      const now = performance.now();
      g.samples.push({ x: e.clientX, y: e.clientY, t: now });
      while (g.samples.length > 2 && now - g.samples[0].t > 90) g.samples.shift();
    }
    wake();
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const g = gesture.current;
    pointers.current.delete(e.pointerId);
    if (!g) return;
    if (g.pinch) {
      if (pointers.current.size === 0) gesture.current = null;
      return;
    }
    const now = performance.now();
    const s = g.samples;
    if (s.length >= 2 && g.moved > 6) {
      const a = s[0];
      const b = s[s.length - 1];
      const dt = Math.max(16, b.t - a.t);
      const z = cam.current.z;
      const max = 4200;
      vel.current = {
        x: Math.max(-max, Math.min(max, (-(b.x - a.x) / dt) * 1000)) / z,
        y: Math.max(-max, Math.min(max, (-(b.y - a.y) / dt) * 1000)) / z,
      };
    } else if (g.moved <= 6 && now - g.t < 350) {
      // A tap.
      const plate = plateAt(e.clientX, e.clientY);
      if (plate) {
        if (plate !== currentRef.current) flyToCluster(byslug.get(plate)!);
        toggleInfo(true);
      } else if (cam.current.z <= 0.4) {
        const p = toWorld(e.clientX, e.clientY);
        flyToCluster(nearestCluster(world, p.x, p.y));
      } else if (g.type === "touch") {
        const t = tileAt(e.clientX, e.clientY);
        if (t) tileFit(t);
      }
    }
    gesture.current = null;
    wake();
  };
  const onDoubleClick = (e: React.MouseEvent) => {
    const t = tileAt(e.clientX, e.clientY);
    if (t) tileToOneToOne(t);
  };

  // Keys. The dialog owns the keyboard while it's open.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === "Escape") {
      e.preventDefault();
      if (infoRef.current) toggleInfo(false);
      else close();
      return;
    }
    if (infoRef.current) return;
    if (k === "i" || k === "I") return toggleInfo();
    if (k === "l" || k === "L") return toggleList();
    if (mode !== "gl") return;
    const z = cam.current.z;
    const push = (x: number, y: number) => {
      e.preventDefault();
      flight.current = null;
      vel.current = { x: vel.current.x + (x * 1000) / z, y: vel.current.y + (y * 1000) / z };
      wake();
    };
    if (k === "ArrowLeft") push(-1, 0);
    else if (k === "ArrowRight") push(1, 0);
    else if (k === "ArrowUp") push(0, -1);
    else if (k === "ArrowDown") push(0, 1);
    else if (k === "+" || k === "=") zoomBy(1.35);
    else if (k === "-" || k === "_") zoomBy(1 / 1.35);
    else if (k === "0") fitAll();
    else if (k === "[") step(-1);
    else if (k === "]") step(1);
  };

  // Back and forward between flights: fly to whatever the URL now says.
  useEffect(() => {
    const onPop = () => {
      const slug = location.pathname.split("/").pop() ?? "";
      const c = byslug.get(slug);
      if (c) flyToCluster(c, "replace");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [byslug, flyToCluster]);

  const setEl = (key: string) => (el: HTMLElement | null) => {
    if (el) domEls.current.set(key, el);
    else domEls.current.delete(key);
  };

  const curTiles = world.tiles.filter((t) => t.slug === current);

  return (
    <dialog
      ref={dialog}
      aria-label={`${copy.label}: ${meta.name}`}
      className={cn("board", closing && "is-closing", info && "has-info")}
      data-mode={mode}
      data-keys-owner=""
      tabIndex={-1}
      onCancel={(e) => {
        e.preventDefault();
        if (infoRef.current) toggleInfo(false);
        else close();
      }}
      onKeyDown={onKeyDown}
    >
      {mode === "list" ? <BoardList data={data} current={current} onCurrent={(s) => announce(s, "replace")} autoScroll /> : null}
      {
        <div
          ref={surface}
          hidden={mode === "list"}
          className="board-surface"
          data-cursor="drag"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={onDoubleClick}
        >
          <canvas ref={canvas} className="board-canvas" aria-hidden="true" />
          <div className="board-layer" aria-hidden="false">
            {world.blocks.map((b) =>
              b.kind === "plate" ? (
                <div key={blockKey(b)} ref={setEl(blockKey(b))} className="board-plate" style={{ width: b.w, height: b.h }} data-current={b.slug === current || undefined}>
                  <Plate m={data.meta[b.slug]} />
                </div>
              ) : (
                <div key={blockKey(b)} ref={setEl(blockKey(b))} className="board-card" style={{ width: b.w, height: b.h }}>
                  <p className="font-display text-[30px] font-[760] uppercase leading-none text-chrome [font-stretch:115%]">{b.card?.name}</p>
                  <p className="mt-3 text-[17px] leading-snug text-silver">{b.card?.line}</p>
                </div>
              ),
            )}
            {curTiles.map((t) => (
              <button
                key={t.id}
                ref={setEl(`tile:${t.id}`)}
                type="button"
                className="board-tile-btn"
                aria-label={t.frame.alt}
                onClick={() => tileToOneToOne(t)}
                onFocus={() => {
                  const { vw, vh } = size();
                  const c = cam.current;
                  const dx = wrap(t.x + t.w / 2 - c.x, world.w) * c.z;
                  const dy = wrap(t.y + t.h / 2 - c.y, world.h) * c.z;
                  if (Math.abs(dx) > vw * 0.4 || Math.abs(dy) > vh * 0.4) flyTo({ x: t.x + t.w / 2, y: t.y + t.h / 2, z: c.z }, 12);
                }}
              />
            ))}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- the take's ghost frame, animated with WAAPI */}
          <img ref={ghost} alt="" aria-hidden="true" className="board-ghost" />
        </div>
      }

      {/* HUD: the four corners. */}
      <div className="board-hud board-hud-tl">
        <p className="label text-steel">{copy.program}</p>
        <p className="board-program">{meta.name}</p>
        <p className="label mt-1 flex items-center gap-2 text-silver">
          <StatusDot kind={meta.status.kind} />
          {meta.status.label}
        </p>
      </div>
      <div className="board-hud board-hud-tr">
        <CardClock className="label tnum text-silver" />
        {mode === "gl" ? <span className="label tnum text-steel">{copy.zoom} {zoomPct}%</span> : null}
        {hasGL ? (
          <button type="button" onClick={toggleList} className="board-btn" aria-pressed={mode === "list"} aria-label={mode === "list" ? copy.board : copy.list}>
            <Icon name={mode === "list" ? "grid" : "list"} size={14} />
            <span>{mode === "list" ? copy.board : copy.list}</span>
          </button>
        ) : null}
        <button type="button" onClick={close} className="board-btn board-close" data-cursor="close" aria-label={copy.close}>
          <Icon name="close" size={14} />
        </button>
      </div>
      <div className="board-hud board-hud-bl">
        {meta.stack.length ? <p className="label board-stack text-steel">{meta.stack.join(" / ")}</p> : null}
        <div className="flex gap-1">
          <button type="button" className="board-btn" onClick={() => step(-1)} aria-label={copy.prev}>
            <Icon name="chev-l" size={14} />
          </button>
          <button type="button" className="board-btn" onClick={() => step(1)} aria-label={copy.next}>
            <Icon name="chev-r" size={14} />
          </button>
          {mode === "gl" ? (
            <>
              <button type="button" className="board-btn" onClick={() => zoomBy(1 / 1.35)} aria-label={`${copy.zoom} −`}>
                <Icon name="minus" size={14} />
              </button>
              <button type="button" className="board-btn" onClick={() => zoomBy(1.35)} aria-label={`${copy.zoom} +`}>
                <Icon name="plus" size={14} />
              </button>
              <button type="button" className="board-btn" onClick={fitAll} aria-label={copy.fit}>
                <Icon name="fit" size={14} />
              </button>
            </>
          ) : null}
        </div>
      </div>
      <p className="board-hud board-hint label">
        <span className="board-hint-fine">{copy.hint}</span>
        <span className="board-hint-touch">{copy.hintTouch}</span>
      </p>
      <div className="board-hud board-hud-br">
        <button type="button" onClick={() => toggleInfo()} className="board-info-btn label-lg" aria-expanded={info} aria-controls="board-info">
          <Icon name="info" size={14} />
          {copy.info}
        </button>
        {mode === "gl" ? (
          <Minimap
            ref={minimap}
            world={world}
            current={current}
            onMove={(x, y) => {
              flight.current = null;
              cam.current.x = x;
              cam.current.y = y;
              wake();
            }}
            onPick={(slug) => flyToCluster(byslug.get(slug)!)}
          />
        ) : null}
      </div>

      <aside id="board-info" className="board-info" data-open={info || undefined} aria-label={copy.info} aria-hidden={!info}>
        <div className="board-info-head">
          <p className="label text-steel">{copy.info}</p>
          <button type="button" onClick={() => toggleInfo(false)} className="board-btn" aria-label={copy.closeInfo} tabIndex={info ? 0 : -1}>
            <Icon name="close" size={14} />
          </button>
        </div>
        <div className="board-info-body" inert={!info}>
          {info ? stories[current] : null}
        </div>
      </aside>

      <p className="sr-only" aria-live="polite">
        {copy.announce}: {meta.name}. {meta.status.label}.
      </p>
      <div className="sr-only">
        <h2>{copy.allScreens}</h2>
        {data.clusters.map((c) => (
          <section key={c.slug}>
            <h3>{c.name}</h3>
            <ul>
              {c.frames.map((f, i) => (
                <li key={i}>
                  {f.alt}{" "}
                  {f.url ? (
                    <a href={f.url} target="_blank" rel="noopener" tabIndex={-1}>
                      {copy.liveSite} ({ui.external})
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </dialog>
  );
}

/** A cluster plate, set like a stencil on a flight case. Drawn at world size; the board scales it. */
function Plate({ m }: { m: BoardData["meta"][string] }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="label text-[13px] text-steel">{m.sector}</span>
        <span className="label flex items-center gap-2 text-[13px] text-silver">
          <StatusDot kind={m.status.kind} />
          {m.status.label}
        </span>
      </div>
      <p className="board-plate-name">{m.name}</p>
      <div className="label flex justify-between gap-4 text-[13px] text-steel">
        <span className="truncate">{m.role ?? m.sector}</span>
        <span className="shrink-0 text-silver">{m.period ?? m.year}</span>
      </div>
    </div>
  );
}
