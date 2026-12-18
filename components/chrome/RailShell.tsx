"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { nav, ui } from "@/content/ui";
import { site } from "@/content/site";
import { RAIL_KEY } from "@/lib/theme";
import { FRAME, prefersReducedMotion } from "@/lib/motion";
import { tick } from "@/lib/sound";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";
import { isCurrent } from "./Nav";

type RailState = "pinned" | "tucked";
const TAUGHT_KEY = "rail-taught";
/** Set once the visitor has opened the rail themselves; after that it never peeks on its own. */
const KNOWN_KEY = "rail-known";
/** One peek per session. */
const PEEKED_KEY = "rail-peeked";
/** How long the peek holds open before it folds back into the strip. */
const PEEK_HOLD = 1400;

const read = (): RailState => (typeof document !== "undefined" && document.documentElement.getAttribute("data-rail") === "pinned" ? "pinned" : "tucked");

const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

/**
 * The rail as a console channel strip. Tucked (the default), it is a 64px strip: monogram, cue
 * keys that still navigate, the name on a scribble strip, and a fader cap. Hover the cap and the
 * full rail unfolds out of the strip's edge over the page (clip and transforms, nothing reflows)
 * and folds back into it; click it or press \ to pin it open. The first time a visitor scrolls
 * past half a screen in a session, the rail opens on its own for a moment and folds back into the
 * cap, with a caption, so nobody misses that there's more in it. Anyone who has opened it
 * themselves is never shown that again. The state is set by the head script before paint.
 */
export function RailShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<RailState>("tucked");
  const [peek, setPeek] = useState(false);
  const [hint, setHint] = useState(false);
  const [receiving, setReceiving] = useState(false);
  const leaveTimer = useRef(0);
  const enterTimer = useRef(0);
  const autoTimer = useRef(0);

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
      localStorage.setItem(KNOWN_KEY, "1");
    } catch {}
    clearTimeout(autoTimer.current);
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

  // The peek: the first time the visitor scrolls past half a screen this session, the rail
  // unfolds on its own, holds, and folds back into the fader cap, which lights as it lands, then a
  // caption says how to open it. Reduced motion gets the caption only. Skipped for anyone who has
  // opened the rail before, when it's pinned, and while a dialog (the board) is open.
  useEffect(() => {
    if (!matchMedia("(min-width: 75rem) and (hover: hover)").matches) return;
    try {
      if (localStorage.getItem(KNOWN_KEY) || sessionStorage.getItem(PEEKED_KEY)) return;
    } catch {
      return;
    }
    const timers: number[] = [];
    const onScroll = () => {
      if (window.scrollY < window.innerHeight * 0.5) return;
      window.removeEventListener("scroll", onScroll);
      if (read() === "pinned" || document.querySelector("dialog[open]")) return;
      try {
        sessionStorage.setItem(PEEKED_KEY, "1");
      } catch {}
      const caption = (after: number) => {
        timers.push(window.setTimeout(() => setHint(true), after));
        timers.push(window.setTimeout(() => setHint(false), after + 3800));
      };
      if (prefersReducedMotion()) return caption(0);
      setPeek(true);
      // Folds back after the hold, unless the pointer has gone into the panel (then it stays open).
      autoTimer.current = window.setTimeout(() => {
        setPeek(false);
        setReceiving(true);
        timers.push(window.setTimeout(() => setReceiving(false), 16 * FRAME));
      }, 12 * FRAME + PEEK_HOLD);
      caption(12 * FRAME + PEEK_HOLD + 12 * FRAME);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(autoTimer.current);
      timers.forEach(clearTimeout);
    };
  }, []);

  const startPeek = () => {
    clearTimeout(leaveTimer.current);
    clearTimeout(autoTimer.current);
    if (state !== "tucked") return;
    enterTimer.current = window.setTimeout(() => {
      setPeek(true);
      setHint(false);
      try {
        localStorage.setItem(KNOWN_KEY, "1");
      } catch {}
    }, 160);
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
          className={cn("rail-handle", hint && "is-hinting", receiving && "is-receiving")}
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
        onMouseEnter={() => {
          clearTimeout(leaveTimer.current);
          clearTimeout(autoTimer.current);
        }}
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
