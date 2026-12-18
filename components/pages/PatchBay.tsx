"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toolkitCopy as copy } from "@/content/toolkit";
import { cn } from "@/lib/cn";
import { depthOn } from "@/lib/theme";

export interface BayTool {
  id: string;
  label: string;
  outs: string[];
}
export interface BayGroup {
  id: string;
  title: string;
  line: string;
  tools: BayTool[];
}
export interface BayOut {
  id: string;
  label: string;
  sub: string;
  href: string;
  tools: string[];
}

type Active = { kind: "tool" | "out"; id: string } | null;
type Pt = { x: number; y: number };

/** The resting curve of a cord: a cubic with a little sag, more for long vertical runs. */
function cordCurve(a: Pt, b: Pt): [Pt, Pt] {
  const dx = b.x - a.x;
  const sag = 22 + Math.abs(b.y - a.y) * 0.06;
  return [
    { x: a.x + dx * 0.45, y: a.y + sag },
    { x: b.x - dx * 0.45, y: b.y + sag },
  ];
}

/*
 * 3D prototype: lit cords hang for real. Each is a rope of N points integrated with verlet under
 * gravity, its segments held to length, both plugs pinned. Lighting a tool kicks its cords so they
 * swing and settle; only lit cords are simulated, and the loop sleeps once they're still.
 */
const N = 20;
const GRAVITY = 1800; // px/s²
const STEP = 1 / 60;
interface Rope {
  p: Float32Array;
  q: Float32Array;
  rest: number;
  path: SVGPathElement;
  still: number;
}
function ropePath(p: Float32Array) {
  let d = `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  for (let i = 1; i < N - 1; i++) {
    const mx = (p[i * 2] + p[i * 2 + 2]) / 2;
    const my = (p[i * 2 + 1] + p[i * 2 + 3]) / 2;
    d += ` Q${p[i * 2].toFixed(1)} ${p[i * 2 + 1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  return `${d} L${p[(N - 1) * 2].toFixed(1)} ${p[(N - 1) * 2 + 1].toFixed(1)}`;
}
function makeRope(a: Pt, b: Pt, path: SVGPathElement, kick: number): Rope {
  const [c1, c2] = cordCurve(a, b);
  const p = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const u = 1 - t;
    p[i * 2] = u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x;
    p[i * 2 + 1] = u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y;
  }
  let len = 0;
  for (let i = 0; i < N - 1; i++) len += Math.hypot(p[i * 2 + 2] - p[i * 2], p[i * 2 + 3] - p[i * 2 + 1]);
  const q = Float32Array.from(p);
  // The kick: the middle of the cord gets a little sideways and upward velocity.
  for (let i = 1; i < N - 1; i++) {
    const k = Math.sin((Math.PI * i) / (N - 1));
    q[i * 2] -= kick * 2.4 * k;
    q[i * 2 + 1] += 1.2 * k;
  }
  return { p, q, rest: (len / (N - 1)) * 1.035, path, still: 0 };
}
function stepRope(r: Rope) {
  const { p, q } = r;
  let moved = 0;
  for (let i = 1; i < N - 1; i++) {
    const x = p[i * 2];
    const y = p[i * 2 + 1];
    const vx = (x - q[i * 2]) * 0.975;
    const vy = (y - q[i * 2 + 1]) * 0.975;
    q[i * 2] = x;
    q[i * 2 + 1] = y;
    p[i * 2] = x + vx;
    p[i * 2 + 1] = y + vy + GRAVITY * STEP * STEP;
    moved = Math.max(moved, Math.abs(vx) + Math.abs(vy));
  }
  for (let k = 0; k < 18; k++) {
    for (let i = 0; i < N - 1; i++) {
      const ax = p[i * 2], ay = p[i * 2 + 1], bx = p[i * 2 + 2], by = p[i * 2 + 3];
      const dx = bx - ax, dy = by - ay;
      const d = Math.hypot(dx, dy) || 1;
      const diff = (d - r.rest) / d;
      const wa = i === 0 ? 0 : i + 1 === N - 1 ? 1 : 0.5;
      const wb = i + 1 === N - 1 ? 0 : i === 0 ? 1 : 0.5;
      p[i * 2] += dx * diff * wa;
      p[i * 2 + 1] += dy * diff * wa;
      p[i * 2 + 2] -= dx * diff * wb;
      p[i * 2 + 3] -= dy * diff * wb;
    }
  }
  r.still = moved < 0.025 ? r.still + 1 : 0;
  r.path.setAttribute("d", ropePath(p));
  return r.still < 45;
}

/**
 * The tech rider as a patch bay. Every tool is a jack; cords run to the projects and roles whose
 * stack lists it. Hover or focus a tool and its cords light infrared; hover a project and its tools
 * light up. On small screens the cords give way to a plain "Used in" line under each tool.
 */
export function PatchBay({ groups, outs }: { groups: BayGroup[]; outs: BayOut[] }) {
  const [active, setActive] = useState<Active>(null);
  const bay = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const outName = new Map(outs.map((o) => [o.id, o.label]));
  const pairs = groups.flatMap((g) => g.tools.flatMap((t) => t.outs.map((o) => [t.id, o] as const)));
  const ropes = useRef(new Map<string, Rope>());
  const ropeRaf = useRef(0);

  /** A jack's centre in the panel's own space. With the 3D prototype the panel is tilted, so read
   * layout offsets (untransformed) rather than screen rects. */
  const jack = useCallback((root: HTMLElement, sel: string): Pt | null => {
    const el = root.querySelector<HTMLElement>(sel);
    if (!el) return null;
    if (depthOn()) {
      let x = el.offsetWidth / 2;
      let y = el.offsetHeight / 2;
      let e: HTMLElement | null = el;
      while (e && e !== root) {
        x += e.offsetLeft;
        y += e.offsetTop;
        e = e.offsetParent as HTMLElement | null;
      }
      return e === root ? { x, y } : null;
    }
    const box = root.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
  }, []);

  const draw = useCallback(() => {
    const root = bay.current;
    const s = svg.current;
    if (!root || !s || !matchMedia("(min-width: 1024px)").matches) return;
    const deep = depthOn();
    const box = root.getBoundingClientRect();
    s.setAttribute("width", String(deep ? root.clientWidth : box.width));
    s.setAttribute("height", String(deep ? root.clientHeight : box.height));
    s.querySelectorAll<SVGPathElement>("path[data-t]").forEach((p) => {
      if (ropes.current.has(`${p.dataset.t}|${p.dataset.o}`)) return;
      const a = jack(root, `[data-jack="t:${p.dataset.t}"]`);
      const b = jack(root, `[data-jack="o:${p.dataset.o}"]`);
      if (!a || !b) return;
      const [c1, c2] = cordCurve(a, b);
      p.setAttribute("d", `M${a.x} ${a.y} C${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${b.x} ${b.y}`);
    });
  }, [jack]);

  useEffect(() => {
    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    };
    schedule();
    document.fonts?.ready.then(schedule);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
    };
  }, [draw]);

  // 3D prototype: the lit cords become ropes; the rest stay as drawn.
  useEffect(() => {
    const root = bay.current;
    const s = svg.current;
    const live = ropes.current;
    const want = new Set<string>();
    if (root && s && active && depthOn() && matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)").matches) {
      for (const g of groups)
        for (const t of g.tools)
          for (const o of t.outs) if (active.kind === "tool" ? active.id === t.id : active.id === o) want.add(`${t.id}|${o}`);
    }
    for (const k of [...live.keys()]) if (!want.has(k)) live.delete(k);
    let kick = 1;
    for (const k of want) {
      if (live.has(k) || !root || !s) continue;
      const [t, o] = k.split("|");
      const path = s.querySelector<SVGPathElement>(`path[data-t="${t}"][data-o="${o}"]`);
      const a = jack(root, `[data-jack="t:${t}"]`);
      const b = jack(root, `[data-jack="o:${o}"]`);
      if (path && a && b) live.set(k, makeRope(a, b, path, (kick = -kick)));
    }
    draw();
    const loop = () => {
      let busy = false;
      for (const r of live.values()) if (stepRope(r)) busy = true;
      ropeRaf.current = busy ? requestAnimationFrame(loop) : 0;
    };
    if (live.size && !ropeRaf.current) ropeRaf.current = requestAnimationFrame(loop);
  }, [active, draw, groups, jack]);
  useEffect(
    () => () => {
      cancelAnimationFrame(ropeRaf.current);
      ropeRaf.current = 0;
    },
    [],
  );

  const lit = (t: string, o: string) => (active ? (active.kind === "tool" ? active.id === t : active.id === o) : false);
  const toolLit = (t: BayTool) => !!active && (active.kind === "tool" ? active.id === t.id : t.outs.includes(active.id));
  const outLit = (o: BayOut) => !!active && (active.kind === "out" ? active.id === o.id : o.tools.includes(active.id));

  return (
    <div ref={bay} className="bay" data-active={active ? "" : undefined} onMouseLeave={() => setActive(null)}>
      <svg ref={svg} className="bay-cords" aria-hidden="true">
        {pairs.map(([t, o]) => (
          <path key={`${t}-${o}`} data-t={t} data-o={o} className={cn("bay-cord", lit(t, o) && "is-lit")} />
        ))}
      </svg>

      <div className="bay-tools">
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`bay-${g.id}`} className="bay-group">
            <header className="bay-group-head">
              <h2 id={`bay-${g.id}`} className="label-lg text-chrome">
                {g.title}
              </h2>
              <p className="text-[0.875rem] leading-snug text-steel">{g.line}</p>
            </header>
            <ul>
              {g.tools.map((t) => {
                const used = t.outs.map((o) => outName.get(o)).filter(Boolean).join(", ");
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      className={cn("bay-tool", toolLit(t) && "is-lit", !t.outs.length && "is-free")}
                      aria-describedby={`used-${t.id}`}
                      onMouseEnter={() => setActive({ kind: "tool", id: t.id })}
                      onFocus={() => setActive({ kind: "tool", id: t.id })}
                      onBlur={() => setActive(null)}
                      onClick={() => setActive((a) => (a?.kind === "tool" && a.id === t.id ? null : { kind: "tool", id: t.id }))}
                    >
                      <span className="bay-tool-label">{t.label}</span>
                      <span className="bay-count label">{t.outs.length || "·"}</span>
                      <span className="bay-jack" data-jack={`t:${t.id}`} aria-hidden="true" />
                    </button>
                    <p id={`used-${t.id}`} className="bay-used label">
                      {t.outs.length ? `${copy.usedIn}: ${used}` : copy.unpatched}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <aside className="bay-outs" aria-label={copy.outputs}>
        <p className="label mb-3 text-steel">{copy.outputs}</p>
        <ul>
          {outs.map((o) => (
            <li key={o.id}>
              <Link
                href={o.href}
                className={cn("bay-out", outLit(o) && "is-lit")}
                onMouseEnter={() => setActive({ kind: "out", id: o.id })}
                onFocus={() => setActive({ kind: "out", id: o.id })}
                onBlur={() => setActive(null)}
              >
                <span className="bay-jack" data-jack={`o:${o.id}`} aria-hidden="true" />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[0.9375rem] font-medium text-chrome">{o.label}</span>
                  <span className="label truncate text-steel">{o.sub}</span>
                </span>
                <span className="bay-count label ml-auto">{o.tools.length}</span>
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
