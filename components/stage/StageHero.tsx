import { Suspense } from "react";
import { preload } from "react-dom";
import { site } from "@/content/site";
import { home, nav } from "@/content/ui";
import { Crawl } from "@/components/chrome/Crawl";
import { Icon } from "@/components/ui/Icon";
import { nobr } from "@/lib/typo";
import { Breath } from "./Name";
import { Projection } from "./Projection";
import { TallyCard } from "./TallyCard";

/**
 * The stage. The portrait is projected on the right, the name sits behind his shoulders, the
 * identity line says in plain words who this is, and the tally card says what's on air.
 */
export function StageHero() {
  preload(site.photo.poster, { as: "image", fetchPriority: "high" });
  const cue = nav[0];
  return (
    <section className="hero" aria-labelledby="hero-name">
      <div className="hero-top settle">
        <p className="label flex items-center gap-3 text-steel">
          <span className="border border-seam-strong px-1.5 py-0.5 text-chrome">{cue.cue}</span>
          <span>{cue.title}</span>
        </p>
        <p className="hero-identity">{nobr(site.identity)}</p>
      </div>

      <Breath className="hero-name">
        <h1 id="hero-name" className="display chrome-text is-swept">
          <span className="block">{site.first}</span>
          <span className="hero-name-l2 block">{site.last}</span>
        </h1>
      </Breath>

      <Suspense fallback={null}>
        <Projection className="hero-portrait" />
      </Suspense>

      <div className="hero-foot">
        <TallyCard />
        <a href="#reel" className="label mb-1 hidden items-center gap-2 bg-void/70 px-2 py-1 text-steel hover:text-chrome md:flex">
          {home.scrollHint}
          <Icon name="arrow-s" size={12} />
        </a>
      </div>

      <Suspense fallback={null}>
        <Crawl className="hero-crawl" />
      </Suspense>
    </section>
  );
}
