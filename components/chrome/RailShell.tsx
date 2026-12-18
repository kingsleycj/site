"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { nav, ui } from "@/content/ui";
import { site } from "@/content/site";
import { RAIL_KEY } from "@/lib/theme";
import { prefersReducedMotion } from "@/lib/motion";
import { tick } from "@/lib/sound";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";
import { isCurrent } from "./Nav";

type RailState = "pinned" | "tucked";
const TAUGHT_KEY = "rail-taught";

const read = (): RailState => (typeof document !== "undefined" && document.documentElement.getAttribute("data-rail") === "pinned" ? "pinned" : "tucked");

const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

/**
 * The rail as a console channel strip. Tucked (the default), it is a 64px strip: monogram, cue
 * keys that still navigate, the name on a scribble strip, and a fader cap. Hover the cap and the
 * whole rail slides out over the page (transforms only, nothing reflows); click it or press \ to
 * pin it open. A first visit gets one slow peek and a caption, so nobody misses that it opens.
 * The state is set by the head script before paint and remembered.
 */
export function RailShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<RailState>("tucked");
  const [peek, setPeek] = useState(false);
  const [hint, setHint] = useState(false);
  const leaveTimer = useRef(0);
  const enterTimer = useRef(0);

  // Adopt what the head script decided; keep data-page current for the duplicate rules in CSS.
  useEffect(() => {
    const raf = requestAnimationFrame(() => setState(read()));
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    document.documentElement.setAttribute("data-page", pathname.split("/")[1] || "home");
  }, [pathname]);

  const apply = useCallback((next: RailState) => {
    document.documentElement.setAttribute("data-rail", next);
    try {
      localStorage.setItem(RAIL_KEY, next);
      localStorage.setItem(TAUGHT_KEY, "1");
    } catch {}
    setState(next);
    setPeek(false);
    setHint(false);
    tick();
  }, []);
  const toggle = useCallback(() => apply(read() === "pinned" ? "tucked" : "pinned"), [apply]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "\\" || e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || document.querySelector("dialog[open]")) return;
      if (!matchMedia("(min-width: 75rem)").matches) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  // One slow peek and a caption on the first visit, after the preloader.
  useEffect(() => {
    let taught = true;
    try {
      taught = !!localStorage.getItem(TAUGHT_KEY);
    } catch {}
    if (taught || read() === "pinned" || !matchMedia("(min-width: 75rem) and (hover: hover)").matches) return;
    const reduced = prefersReducedMotion();
    const t1 = window.setTimeout(() => {
      setHint(true);
      if (!reduced) setPeek(true);
    }, 1800);
    const t2 = window.setTimeout(() => setPeek(false), 3600);
    const t3 = window.setTimeout(() => {
      setHint(false);
      try {
        localStorage.setItem(TAUGHT_KEY, "1");
      } catch {}
    }, 7000);
    return () => [t1, t2, t3].forEach(clearTimeout);
  }, []);

  const startPeek = () => {
    clearTimeout(leaveTimer.current);
    if (state !== "tucked") return;
    enterTimer.current = window.setTimeout(() => setPeek(true), 160);
  };
  const endPeek = () => {
    clearTimeout(enterTimer.current);
    leaveTimer.current = window.setTimeout(() => setPeek(false), 260);
  };

  const pinned = state === "pinned";

  return (
    <aside aria-label={ui.rail.label} className="rail" data-state={state}>
      {/* The channel strip, shown while tucked. */}
      <div className="rail-strip" inert={pinned}>
        <Link href="/" className="rail-mono" aria-label={site.name}>
          KN
        </Link>
        <a href={site.humstage.href} target="_blank" rel="noopener" className="rail-strip-onair" aria-label={`${ui.rail.onAir}: ${site.humstage.name} (${ui.external})`} data-tip={`${ui.rail.onAir}: ${site.humstage.name}`}>
          <span className="status-dot" data-kind="live" aria-hidden="true" />
        </a>
        <nav aria-label={ui.rail.navLabel} className="rail-keys">
          <ul>
            {nav.map((n) => {
              const current = isCurrent(n.href, pathname);
              return (
                <li key={n.id}>
                  <Link href={n.href} className="rail-key" aria-current={current ? "page" : undefined} data-tip={n.label}>
                    <span className="rail-led" aria-hidden="true" />
                    <span className="label" aria-hidden="true">
                      {n.cue}
                    </span>
                    <span className="sr-only">{n.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <p className="rail-scribble label" aria-hidden="true">
          {site.wordmark} · {site.roleLine}
        </p>
        <div className="rail-handle-wrap">
        <button
          type="button"
          className={cn("rail-handle", hint && "is-hinting")}
          aria-expanded={false}
          aria-controls="rail-panel"
          aria-label={ui.rail.open}
          onClick={toggle}
          onMouseEnter={startPeek}
          onMouseLeave={endPeek}
          onFocus={() => setHint(false)}
          data-cursor="open"
          data-cursor-label={ui.rail.open}
        >
          <span className="rail-grip" aria-hidden="true" />
          <span className="rail-chevrons" aria-hidden="true">
            <Icon name="chev-r" size={12} />
            <Icon name="chev-r" size={12} />
          </span>
          <span className="rail-handle-label label" aria-hidden="true">
            {ui.rail.handle}
          </span>
        </button>
        {hint ? (
          <p className="rail-hint label" role="status">
            {ui.rail.hint}
          </p>
        ) : null}
        </div>
        <Link href="/contact/brief" className="rail-strip-write" aria-label={ui.rail.write} data-tip={ui.rail.write}>
          <Icon name="arrow-e" size={14} />
        </Link>
      </div>

      {/* The full rail: in place when pinned, sliding over the page when peeked. */}
      <div
        id="rail-panel"
        className={cn("rail-panel", peek && "is-peek")}
        inert={!pinned && !peek}
        onMouseEnter={() => clearTimeout(leaveTimer.current)}
        onMouseLeave={() => !pinned && endPeek()}
        onClickCapture={(e) => {
          if ((e.target as Element).closest("a")) setPeek(false);
        }}
      >
        <button
          type="button"
          className="rail-tuck"
          onClick={() => (pinned ? apply("tucked") : apply("pinned"))}
          aria-expanded={pinned}
          aria-controls="rail-panel"
          aria-label={pinned ? ui.rail.tuck : ui.rail.pin}
          title={pinned ? ui.rail.tuck : ui.rail.pin}
        >
          <Icon name={pinned ? "chev-l" : "chev-r"} size={14} />
        </button>
        {children}
      </div>
    </aside>
  );
}
