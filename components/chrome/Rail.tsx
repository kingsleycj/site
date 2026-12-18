import Link from "next/link";
import { Suspense } from "react";
import { site } from "@/content/site";
import { ui } from "@/content/ui";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { Icon } from "@/components/ui/Icon";
import { StatusDot } from "@/components/ui/Status";
import { CueList } from "./CueList";
import { Nav, NavList } from "./Nav";
import { Timecode } from "./Timecode";
import { Toggles } from "./Toggles";
import { RailShell } from "./RailShell";

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link href="/" className={className}>
      <span className="block font-display text-[0.9375rem] font-[720] uppercase leading-none tracking-[0.01em] text-chrome [font-stretch:125%]">
        {site.wordmark}
      </span>
    </Link>
  );
}

export function OnAir({ className }: { className?: string }) {
  return (
    <p className={className}>
      <span className="label inline-flex items-center gap-2 text-steel">
        <StatusDot kind="live" />
        <span>{ui.rail.onAir}:</span>
        <ExternalLink href={site.humstage.href} className="text-chrome hover:text-ir">
          {site.humstage.name}
        </ExternalLink>
      </span>
    </p>
  );
}

export function WriteTile({ className }: { className?: string }) {
  return (
    <Link
      href="/contact/brief"
      className={`gloss brushed group flex items-center gap-3 rounded-sm border border-seam p-2 pr-3 transition-colors duration-[var(--f4)] hover:border-seam-strong ${className ?? ""}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a 6 KB pre-dithered thumbnail; next/image adds nothing here */}
      <img src={site.photo.thumb} alt="" width={40} height={50} className="h-[50px] w-[40px] shrink-0 bg-void object-cover" />
      <span className="label-lg flex-1 text-chrome">{ui.rail.writeToMe}</span>
      <Icon name="arrow-e" className="text-steel transition-transform duration-[var(--f4)] group-hover:translate-x-0.5 group-hover:text-ir" />
    </Link>
  );
}

/**
 * The rail on desktop. RailShell owns tucked, pinned and peeked; this is the full panel it shows.
 * The on-air line hides on the home page (the stage carries it) and the run of show hides on the
 * experience page (the cue sheet carries it), so nothing appears twice on one screen.
 */
export function Rail() {
  return (
    <RailShell>
      <div aria-hidden="true" className="brushed pointer-events-none absolute inset-y-0 right-0 w-[3px] opacity-80" />
      <div className="flex flex-col gap-5 px-5 pt-6">
        <div>
          <Wordmark />
          <p className="label mt-2 text-steel">{site.roleLine}</p>
        </div>
        <Timecode />
        <OnAir className="rail-onair" />
      </div>
      <nav aria-label={ui.rail.navLabel} className="mt-6 px-1">
        <Suspense fallback={<NavList pathname={null} />}>
          <Nav />
        </Suspense>
      </nav>
      <section aria-labelledby="rail-ros" className="rail-ros mt-6 flex min-h-0 flex-1 flex-col px-5">
        <h2 id="rail-ros" className="label flex items-baseline justify-between border-b border-seam pb-2 text-steel">
          <span>{ui.rail.runOfShow}</span>
          <span className="text-steel">{ui.rail.runOfShowPlain}</span>
        </h2>
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
          <CueList />
        </div>
      </section>
      <div className="mt-auto flex flex-col gap-3 border-t border-seam px-5 pb-5 pt-4">
        <WriteTile />
        <Toggles />
      </div>
    </RailShell>
  );
}
