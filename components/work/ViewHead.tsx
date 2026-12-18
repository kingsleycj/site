import type { ReactNode } from "react";
import { nav, work } from "@/content/ui";
import type { View } from "@/lib/views";

/** The head Flat and Volumetric share with the reel: cue, title, the switch, and this view's hint. */
export function ViewHead({ view, switcher, id }: { view: Exclude<View, "reel">; switcher: ReactNode; id: string }) {
  const cue = nav.find((n) => n.id === "work")!.cue;
  return (
    <div className="views-head">
      <div className="flex items-center gap-3">
        <span className="label border border-seam-strong px-1.5 py-0.5 text-chrome">{cue}</span>
        <h1 id={id} className="label text-steel">
          {work.plain} · <span className="text-silver">{work.title}</span>
        </h1>
      </div>
      {switcher}
      <p className="label views-hint text-steel">
        <span className="hint-fine">{work.views[view].hint}</span>
        <span className="hint-touch">{work.views[view].hintTouch}</span>
      </p>
    </div>
  );
}
