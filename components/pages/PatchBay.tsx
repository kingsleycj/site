"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toolkitCopy as copy } from "@/content/toolkit";
import { cn } from "@/lib/cn";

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

  const draw = useCallback(() => {
    const root = bay.current;
    const s = svg.current;
    if (!root || !s || !matchMedia("(min-width: 1024px)").matches) return;
    const box = root.getBoundingClientRect();
    s.setAttribute("width", String(box.width));
    s.setAttribute("height", String(box.height));
    const pos = (sel: string) => {
      const el = root.querySelector<HTMLElement>(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
    };
    s.querySelectorAll<SVGPathElement>("path[data-t]").forEach((p) => {
      const a = pos(`[data-jack="t:${p.dataset.t}"]`);
      const b = pos(`[data-jack="o:${p.dataset.o}"]`);
      if (!a || !b) return;
      const dx = b.x - a.x;
      const sag = 22 + Math.abs(b.y - a.y) * 0.06;
      p.setAttribute("d", `M${a.x} ${a.y} C${a.x + dx * 0.45} ${a.y + sag}, ${b.x - dx * 0.45} ${b.y + sag}, ${b.x} ${b.y}`);
    });
  }, []);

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
