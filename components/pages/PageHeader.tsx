import type { ReactNode } from "react";
import Link from "next/link";
import { nav, ui, type NavId } from "@/content/ui";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

/**
 * Every page opens the same way: the cue number and the plain word in mono, then the metaphor as
 * the title in chrome. A hiring manager reads "Experience"; the page is called "Run of show".
 */
export function PageHeader({ id, lead, children, className }: { id: NavId; lead?: ReactNode; children?: ReactNode; className?: string }) {
  const item = nav.find((n) => n.id === id)!;
  return (
    <header className={cn("settle flex flex-col gap-5 border-b border-seam pb-8", className)}>
      <p className="label flex items-center gap-3 text-steel">
        <span className="border border-seam-strong px-1.5 py-0.5 text-chrome">{item.cue}</span>
        <span>{item.label}</span>
      </p>
      <h1 className="display chrome-text is-swept text-[clamp(2.75rem,8vw,7.5rem)]">{item.title}</h1>
      {lead ? <p className="max-w-[38rem] text-lg leading-relaxed text-silver">{lead}</p> : null}
      {children}
    </header>
  );
}

/** The end of every page points somewhere, so nobody hits a dead end. */
export function NextCue({ from }: { from: NavId }) {
  const i = nav.findIndex((n) => n.id === from);
  const next = nav[(i + 1) % nav.length];
  return (
    <nav aria-label={ui.next.label} className="next-cue mt-24 border-t border-seam pt-6">
      <span aria-hidden="true" className="next-cue-ghost">
        {next.cue}
      </span>
      <Link href={next.href} className="group flex items-end justify-between gap-6 py-2">
        <span className="flex flex-col gap-3">
          <span className="label text-steel">
            {ui.next.label} · {next.cue} · {next.label}
          </span>
          <span className="next-cue-title display chrome-text text-[clamp(2rem,6vw,4.5rem)]">{next.title}</span>
        </span>
        <span className="mb-2 flex h-12 w-12 shrink-0 items-center justify-center border border-seam-strong text-chrome transition-colors duration-[var(--f4)] group-hover:border-ir group-hover:bg-ir group-hover:text-on-ir">
          <Icon name="arrow-e" size={20} />
        </span>
      </Link>
    </nav>
  );
}

/** Page frame: padding and max width inside the stage. */
export function Stage({ children, className, wide }: { children: ReactNode; className?: string; wide?: boolean }) {
  return (
    <div className={cn("relative z-[1] mx-auto w-full px-5 pb-28 pt-10 sm:px-8 rail:px-12 rail:pb-16 rail:pt-14", wide ? "max-w-[1600px]" : "max-w-[1240px]", className)}>
      {children}
    </div>
  );
}
