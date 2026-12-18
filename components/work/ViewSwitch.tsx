"use client";

import Link from "next/link";
import { useId } from "react";
import { work } from "@/content/ui";
import { VIEWS, viewSearch, type View } from "@/lib/views";

/**
 * Reel / Flat / Volumetric as a native radio group, so arrows, Tab and screen readers behave the
 * way they do everywhere else. The current option is inverted in chrome with an infrared tally
 * edge, like the reel's index rows. Volumetric carries a small CSS-3D slab that turns every few
 * seconds while it isn't chosen (paused on hover and focus, gone under reduced motion and hidden
 * with the option under forced colours).
 */
export function ViewSwitch({ view, onChange, onIntent }: { view: View; onChange: (v: View) => void; onIntent?: (v: View) => void }) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={work.views.label} className="vswitch" data-view-switch="">
      {VIEWS.map((v) => (
        <label key={v} className="vswitch-opt label" data-opt={v} onPointerEnter={() => onIntent?.(v)}>
          <input
            type="radio"
            name={name}
            value={v}
            checked={view === v}
            onChange={() => onChange(v)}
            onFocus={() => onIntent?.(v)}
            className="vswitch-input"
            aria-describedby={`${name}-${v}`}
          />
          {v === "volumetric" ? <Slab /> : null}
          <span>{work.views[v].label}</span>
          <span id={`${name}-${v}`} className="sr-only">
            {work.views[v].hint}
          </span>
        </label>
      ))}
    </div>
  );
}

/** A 16×10 slab, 10px deep: front, back and four sides. */
function Slab() {
  return (
    <span className="vslab" aria-hidden="true">
      <span className="vslab-body">
        <i className="vslab-f" />
        <i className="vslab-b" />
        <i className="vslab-t" />
        <i className="vslab-d" />
        <i className="vslab-l" />
        <i className="vslab-r" />
      </span>
    </span>
  );
}

/** The home page's reel keeps its place and points to the other two views. */
export function ViewLinks() {
  return (
    <p className="label vlinks text-steel">
      <span>{work.views.also}</span>
      {VIEWS.filter((v) => v !== "reel").map((v) => (
        <Link key={v} href={`/work${viewSearch(v)}`} className="vlinks-a">
          {work.views[v].label}
        </Link>
      ))}
    </p>
  );
}
