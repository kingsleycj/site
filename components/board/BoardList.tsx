"use client";

import { useEffect, useRef } from "react";
import type { BoardData } from "@/lib/media";
import { srcSet } from "@/lib/frame";
import { StatusDot } from "@/components/ui/Status";

/**
 * The board as a plain scrolling grid: every cluster in reel order, every screen with its alt text.
 * Used under reduced motion, without WebGL2, and whenever someone prefers "List view".
 */
export function BoardList({ data, current, onCurrent, autoScroll = false }: { data: BoardData; current: string; onCurrent?: (slug: string) => void; autoScroll?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const first = useRef(current);

  useEffect(() => {
    if (autoScroll) root.current?.querySelector(`#list-${first.current}`)?.scrollIntoView({ block: "start" });
  }, [autoScroll]);

  useEffect(() => {
    const el = root.current;
    if (!el || !onCurrent) return;
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) onCurrent((top.target as HTMLElement).dataset.slug!);
      },
      { root: el, rootMargin: "-20% 0px -60% 0px" },
    );
    el.querySelectorAll("section[data-slug]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [onCurrent]);

  return (
    <div ref={root} className="board-list">
      {data.clusters.map((c) => {
        const m = data.meta[c.slug];
        return (
          <section key={c.slug} id={`list-${c.slug}`} data-slug={c.slug} className="board-list-section" aria-labelledby={`list-h-${c.slug}`}>
            <header className="board-list-head">
              <h2 id={`list-h-${c.slug}`} className="font-display text-[clamp(1.75rem,4vw,3rem)] font-[780] uppercase leading-none text-chrome [font-stretch:118%]">
                {m.name}
              </h2>
              <p className="label flex items-center gap-2 text-silver">
                <StatusDot kind={m.status.kind} />
                {m.status.label} · {m.period ?? m.year}
              </p>
            </header>
            <div className="board-list-grid">
              {c.frames.map((f, i) => (
                <figure key={i} data-device={f.device} data-kind={f.kind}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- pre-generated variants with srcset */}
                  <img
                    src={f.srcs[0].src}
                    srcSet={srcSet(f)}
                    sizes={f.device === "mobile" ? "(min-width: 900px) 14vw, 40vw" : "(min-width: 900px) 30vw, 90vw"}
                    alt={f.alt}
                    width={f.width}
                    height={f.height}
                    loading="lazy"
                    decoding="async"
                  />
                </figure>
              ))}
              {c.cards?.map((card) => (
                <div key={card.name} className="board-list-card">
                  <p className="font-display text-[1.5rem] font-[760] uppercase leading-none text-chrome [font-stretch:115%]">{card.name}</p>
                  <p className="mt-2 text-[0.9375rem] leading-snug text-silver">{card.line}</p>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
