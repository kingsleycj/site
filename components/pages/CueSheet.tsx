"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { experiencePage as copy, roles } from "@/content/experience";
import { projectHref } from "@/content/projects";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

/**
 * The run of show as a cue sheet: CUE | TIME | ROLE | WHERE | NOTES. As a row enters view its cue
 * light goes to standby (ultraviolet), then GO (an infrared flash), then settles. Each row opens to
 * the details. Rows are anchors, so /experience#harmonykloud lands on, and opens, that row.
 */
export function CueSheet() {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (roles.some((r) => r.id === id)) setOpen((s) => new Set(s).add(id));
    };
    const t = requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.lit = "";
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    root.current?.querySelectorAll("[data-cue-row]").forEach((el) => io.observe(el));
    return () => {
      cancelAnimationFrame(t);
      window.removeEventListener("hashchange", fromHash);
      io.disconnect();
    };
  }, []);

  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div ref={root} className="cue-sheet" role="table" aria-label={copy.lead}>
      <div className="cue-head label" role="row">
        <span role="columnheader">{copy.columns.cue}</span>
        <span role="columnheader">{copy.columns.time}</span>
        <span role="columnheader">{copy.columns.role}</span>
        <span role="columnheader">{copy.columns.where}</span>
        <span role="columnheader">{copy.columns.notes}</span>
      </div>
      {roles.map((r) => {
        const isOpen = open.has(r.id);
        return (
          <div key={r.id} id={r.id} className="cue-row" data-cue-row="" data-current={r.current || undefined} data-open={isOpen || undefined} role="rowgroup">
            <div className="cue-line" role="row">
              <span className="cue-cell cue-num" role="cell">
                <span className="cue-light" aria-hidden="true" />
                <span className="label-lg text-chrome">{r.cue}</span>
              </span>
              <span className="cue-cell label tnum text-silver" role="cell">
                {r.period}
              </span>
              <span className="cue-cell" role="cell">
                <button type="button" className="cue-toggle" aria-expanded={isOpen} aria-controls={`${r.id}-details`} onClick={() => toggle(r.id)}>
                  <span className="text-[1.0625rem] font-medium text-chrome">{r.title}</span>
                  <Icon name={isOpen ? "minus" : "plus"} size={14} className="shrink-0 text-steel" />
                  <span className="sr-only">{isOpen ? copy.close : copy.open}</span>
                </button>
              </span>
              <span className="cue-cell" role="cell">
                <span className="block text-silver">{r.orgHref ? <ExternalLink href={r.orgHref} className="hover:text-chrome">{r.org}</ExternalLink> : r.org}</span>
                <span className="label mt-1 block text-steel">{r.place}</span>
              </span>
              <span className="cue-cell text-[0.9375rem] leading-snug text-silver" role="cell">
                {r.current ? (
                  <span className="label mb-1.5 flex items-center gap-2 text-ir">
                    <span className="status-dot" data-kind="live" aria-hidden="true" />
                    {copy.current}
                  </span>
                ) : null}
                {r.note}
              </span>
            </div>
            <div id={`${r.id}-details`} className="cue-details" role="row" hidden={!isOpen}>
              <div role="cell" className="cue-details-inner">
                <ul className="flex flex-col gap-3">
                  {r.details.map((d) => (
                    <li key={d} className="flex gap-3 text-[1rem] leading-relaxed text-silver">
                      <span aria-hidden="true" className="mt-[0.7em] h-px w-3 shrink-0 bg-steel" />
                      {d}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  {r.award ? (
                    <p className="label flex items-center gap-2 text-chrome">
                      <span className="border border-seam-strong px-1.5 py-0.5 text-steel">{copy.award}</span>
                      {r.award.title} · {r.award.detail} · {r.award.date}
                    </p>
                  ) : null}
                  {r.project ? (
                    <Link href={projectHref(r.project)} className={cn("label inline-flex items-center gap-2 text-chrome hover:text-ir")}>
                      {copy.project}
                      <Icon name="arrow-e" size={12} />
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
