"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { nav } from "@/content/ui";
import { FPS } from "@/lib/motion";
import { depthOn } from "@/lib/theme";

const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
/** Programme time: seconds → HH:MM:SS:FF at 25 fps. */
const tc = (s: number) => `${pad(s / 3600)}:${pad((s / 60) % 60)}:${pad(s % 60)}:${pad((s % 1) * FPS)}`;

type Mark = { label: string; at: number; top: number };

const noop = () => () => {};

/**
 * Where you are in the page, as programme time (3D prototype). A thin rule on the right edge with
 * chapter marks (Stage, Reel, Next cue on the home page; the page's sections elsewhere) and a
 * playhead whose timecode ticks as you scroll. Desktop only, decorative: everything it marks is
 * reachable by the keyboard and the rail, so it's hidden from assistive tech.
 */
export function Scrubber() {
  const on = useSyncExternalStore(noop, depthOn, () => false);
  const path = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const [marks, setMarks] = useState<Mark[]>([]);

  useEffect(() => {
    if (!on) return;
    let raf = 0;
    let layoutRaf = 0;
    let max = 1;
    let total = 30;
    let list: Mark[] = [];
    // Scroll position from the listener and the track's height from the last layout pass: the
    // frame callback only writes.
    let y = window.scrollY;
    let trackH = 0;

    const chapters = () => {
      layoutRaf = 0;
      const doc = document.documentElement;
      max = Math.max(1, doc.scrollHeight - innerHeight);
      // A page is about six seconds of programme per screen.
      total = Math.max(30, (doc.scrollHeight / innerHeight) * 6);
      const top = (el: Element) => el.getBoundingClientRect().top + scrollY;
      const found: { label: string; el: Element }[] = [];
      const hero = document.querySelector("main .hero");
      if (hero) {
        found.push({ label: nav[0].title, el: hero });
        const reel = document.querySelector("main #reel");
        if (reel) found.push({ label: nav[1].title, el: reel });
      } else {
        const h1 = document.querySelector("main h1");
        const item = nav.find((n) => n.href !== "/" && path.startsWith(n.href));
        if (h1) found.push({ label: item?.title ?? h1.textContent ?? "", el: h1 });
        document.querySelectorAll("main h2").forEach((h) => {
          if (h.closest(".sr-only, dialog, .bay-group, .brief, .reel") || h.classList.contains("sr-only")) return;
          found.push({ label: (h.textContent ?? "").trim(), el: h });
        });
      }
      const next = document.querySelector("main .next-cue, main .contact-cue");
      if (next) found.push({ label: "Next cue", el: next });
      // Keep marks at least 4% of the track apart, first come first served.
      list = [];
      for (const f of found) {
        const at = Math.min(1, Math.max(0, top(f.el) / max));
        if (list.some((m) => Math.abs(m.at - at) < 0.04)) continue;
        const label = f.label.length > 22 ? `${f.label.slice(0, 21)}…` : f.label;
        list.push({ label, at, top: top(f.el) });
      }
      trackH = root.current?.clientHeight ?? 0;
      y = window.scrollY;
      setMarks(list);
      tick();
    };

    const tick = () => {
      raf = 0;
      const el = root.current;
      if (!el) return;
      const p = Math.min(1, Math.max(0, y / max));
      el.style.setProperty("--p", p.toFixed(4));
      el.style.setProperty("--y", `${(p * trackH).toFixed(1)}px`);
      if (time.current) time.current.textContent = tc(p * total);
      let cur = -1;
      list.forEach((m, i) => {
        if (p + 0.002 >= m.at) cur = i;
      });
      el.querySelectorAll<HTMLElement>(".scrubber-mark").forEach((m, i) => {
        if (i === cur) m.dataset.on = "";
        else delete m.dataset.on;
      });
    };
    const onScroll = () => {
      y = window.scrollY;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const relayout = () => {
      if (!layoutRaf) layoutRaf = requestAnimationFrame(chapters);
    };
    relayout();
    // Pages settle after fonts and lazy content; measure again shortly after arriving.
    const late = window.setTimeout(relayout, 1200);
    const ro = new ResizeObserver(relayout);
    ro.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(layoutRaf);
      clearTimeout(late);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [on, path]);

  if (!on) return null;
  return (
    <div ref={root} className="scrubber" aria-hidden="true">
      <span className="scrubber-track" />
      <span className="scrubber-fill" />
      {marks.map((m) => (
        <span
          key={`${m.label}-${m.at}`}
          className="scrubber-mark"
          style={{ top: `${m.at * 100}%` }}
          onClick={() => window.scrollTo({ top: m.top - 24, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
        >
          <span>{m.label}</span>
        </span>
      ))}
      <span className="scrubber-head" />
      <span ref={time} className="scrubber-tc" />
    </div>
  );
}
