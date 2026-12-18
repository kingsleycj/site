"use client";

import { useState } from "react";
import { ui } from "@/content/ui";
import type { StatusKind } from "@/content/types";
import { Icon } from "@/components/ui/Icon";
import { StatusDot } from "@/components/ui/Status";
import { cn } from "@/lib/cn";

/**
 * The lower-third crawl: a broadcast ticker of honest statuses. It pauses on hover and focus and
 * has a visible pause button (WCAG 2.2.2). Static, as a wrapped list, under reduced motion.
 */
export interface CrawlItem {
  key: string;
  name: string;
  kind: StatusKind;
  label: string;
  extra?: string;
}

export function CrawlTrack({ items, className }: { items: CrawlItem[]; className?: string }) {
  const [paused, setPaused] = useState(false);
  const run = (hidden: boolean) => (
    <ul className="crawl-run" aria-hidden={hidden || undefined}>
      {items.map((it) => (
        <li key={it.key} className="label flex shrink-0 items-center gap-2 pr-10 text-silver">
          <span className="text-chrome">{it.name}</span>
          <StatusDot kind={it.kind} />
          <span>{it.label}</span>
          {it.extra ? <span className="text-steel">— {it.extra}</span> : null}
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label={ui.crawl.label} className={cn("crawl group relative flex items-stretch border-y border-seam bg-satin/85 backdrop-blur-sm", className)} data-paused={paused || undefined}>
      <p className="label flex shrink-0 items-center gap-2 border-r border-seam bg-ir px-3 text-on-ir">{ui.crawl.lead}</p>
      <div className="crawl-window relative min-w-0 flex-1 overflow-hidden py-2.5" tabIndex={0}>
        <div className="crawl-track flex w-max">
          {run(false)}
          {run(true)}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused((v) => !v)}
        aria-pressed={paused}
        aria-label={paused ? ui.crawl.play : ui.crawl.pause}
        className="crawl-button flex w-10 shrink-0 items-center justify-center border-l border-seam text-steel hover:text-chrome"
      >
        <Icon name={paused ? "play" : "pause"} size={14} />
      </button>
    </section>
  );
}
