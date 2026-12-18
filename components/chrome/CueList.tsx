import Link from "next/link";
import { roles, scale } from "@/content/experience";
import { ui } from "@/content/ui";
import { StatusDot } from "@/components/ui/Status";

const months = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return y * 12 + (m - 1);
};

/** "03/22 – 07/23", or "04/26 →" for a current role. */
export function shortPeriod(start: string, end: string | null) {
  const f = (ym: string) => `${ym.slice(5, 7)}/${ym.slice(2, 4)}`;
  return end ? `${f(start)}–${f(end)}` : `${f(start)} →`;
}

/** Where a role sits on the 2022 → now scale, as left and width percentages. */
export function span(start: string, end: string | null) {
  const a = months(scale.start);
  const b = months(scale.end);
  const s = months(start);
  const e = end ? months(end) : b;
  return { left: ((s - a) / (b - a)) * 100, width: (Math.max(1, e - s) / (b - a)) * 100 };
}

/**
 * Run of show: every role, newest first, as cue rows. Hover or focus opens a row to a one-line
 * note and a span bar. Pure CSS; works without JavaScript.
 */
export function CueList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <ol className="flex flex-col">
      {roles.map((r) => {
        const s = span(r.start, r.end);
        return (
          <li key={r.id} className="border-t border-seam first:border-t-0">
            <Link
              href={`/experience#${r.id}`}
              onClick={onNavigate}
              className="group block py-2.5 pr-1 text-steel transition-colors duration-[var(--f4)] hover:text-silver focus-visible:text-silver"
            >
              <span className="flex items-baseline gap-3">
                <span className="label w-6 shrink-0 text-steel">{r.cue}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2 text-[0.8125rem] font-medium leading-tight text-silver group-hover:text-chrome">
                    <span className="min-w-0 truncate">{r.org}</span>
                    {r.current ? <StatusDot kind="live" className="!h-[5px] !w-[5px] self-center" /> : null}
                    <span className="label ml-auto shrink-0 font-normal text-steel">{shortPeriod(r.start, r.end)}</span>
                  </span>
                  <span className="label mt-0.5 block truncate">{r.title}</span>
                </span>
              </span>
              <span className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-[var(--f8)] ease-[var(--dolly)] group-hover:grid-rows-[1fr] group-focus-visible:grid-rows-[1fr]">
                <span className="min-h-0 overflow-hidden pl-9">
                  <span className="block pt-1.5 text-[0.8125rem] leading-snug text-silver">{r.note}</span>
                  <span className="relative mt-2 mb-0.5 block h-[3px] bg-seam" aria-hidden="true">
                    <span
                      className={r.current ? "absolute inset-y-0 bg-ir" : "absolute inset-y-0 bg-steel"}
                      style={{ left: `${s.left}%`, width: `${s.width}%` }}
                    />
                  </span>
                  <span className="label mt-1 flex justify-between text-steel/80" aria-hidden="true">
                    <span>2022</span>
                    <span>{ui.rail.present}</span>
                  </span>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
