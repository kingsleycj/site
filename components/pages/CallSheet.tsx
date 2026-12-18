"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { contact as copy } from "@/content/ui";
import { hhmm, hoursBetween } from "@/lib/timecode";
import { FRAME, prefersReducedMotion } from "@/lib/motion";
import { Icon } from "@/components/ui/Icon";

/** CALL TIME: his local time, the visitor's, and the difference. Placeholders on the server. */
export function CallTime() {
  const [t, setT] = useState<{ lagos: string; mine: string; diff: number; tz: string } | null>(null);
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      setT({ lagos: hhmm(now, site.location.tz), mine: hhmm(now, tz), diff: hoursBetween(now, tz, site.location.tz), tz });
    };
    const first = requestAnimationFrame(tick);
    const id = window.setInterval(tick, 15_000);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(id);
    };
  }, []);
  const rel = (d: number) => {
    if (d === 0) return copy.same;
    const n = Math.abs(d);
    const h = Number.isInteger(n) ? n : n.toFixed(1);
    return `${copy.lagosIs} ${h} ${n === 1 ? copy.hour : copy.hours} ${d > 0 ? copy.ahead : copy.behind}`;
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-baseline gap-3">
        <span className="font-display text-[clamp(2.5rem,6vw,4.25rem)] font-[800] leading-none text-chrome tnum [font-stretch:115%]" suppressHydrationWarning>
          {t?.lagos ?? "--:--"}
        </span>
        <span className="label text-steel">
          {copy.lagosTime} · {site.location.zone}
        </span>
      </p>
      <p className="label text-silver" suppressHydrationWarning>
        {copy.yourTime} {t?.mine ?? "--:--"}
        {t ? ` · ${rel(t.diff)}` : ""}
      </p>
    </div>
  );
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@._-";

/** The email unscrambles once when it comes into view (8 frames at most), and copies in one click. */
export function EmailReveal() {
  const email: string = site.contact.email;
  const [shown, setShown] = useState<string>(email);
  const [copied, setCopied] = useState(false);
  const el = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !el.current) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const run = (now: number) => {
        const p = Math.min(1, (now - start) / (8 * FRAME));
        const fixed = Math.floor(p * email.length);
        setShown(
          email
            .split("")
            .map((ch, i) => (i < fixed ? ch : GLYPHS[(i * 7 + Math.floor(now / FRAME)) % GLYPHS.length].toLowerCase()))
            .join(""),
        );
        if (p < 1) raf = requestAnimationFrame(run);
      };
      raf = requestAnimationFrame(run);
    });
    io.observe(el.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [email]);

  const doCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <a ref={el} href={`mailto:${email}`} className="break-all text-[clamp(1.25rem,2.6vw,1.75rem)] font-medium text-chrome tnum hover:text-ir" aria-label={email}>
        <span aria-hidden="true">{shown}</span>
      </a>
      <button type="button" onClick={doCopy} className="label inline-flex items-center gap-1.5 border border-seam-strong px-2.5 py-1.5 text-silver hover:border-steel hover:text-chrome" aria-label={copy.copyHint}>
        <Icon name={copied ? "check" : "copy"} size={12} />
        <span aria-live="polite">{copied ? copy.copied : copy.copy}</span>
      </button>
    </div>
  );
}
