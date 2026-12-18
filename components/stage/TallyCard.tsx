import { site } from "@/content/site";
import { home, ui } from "@/content/ui";
import { StatusDot } from "@/components/ui/Status";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

/** Bottom-left of the stage: what's on air right now. */
export function TallyCard({ className }: { className?: string }) {
  return (
    <a
      href={site.humstage.href}
      target="_blank"
      rel="noopener"
      data-cursor="newtab"
      className={cn("gloss group block w-full max-w-[320px] rounded-sm border border-seam p-4 transition-colors duration-[var(--f4)] hover:border-ir/60", className)}
    >
      <span className="label flex items-center justify-between text-steel">
        <span className="flex items-center gap-2 text-ir">
          <StatusDot kind="live" />
          {home.onAir}
        </span>
        <span className="tnum">{home.tallySource}</span>
      </span>
      <span className="mt-3 block font-display text-[1.5rem] font-[760] uppercase leading-none text-chrome [font-stretch:118%]">{home.tallyTitle}</span>
      <span className="mt-2 block text-[0.875rem] leading-snug text-silver">{home.tallyLine}</span>
      <span className="label mt-3 flex items-center gap-1.5 text-chrome">
        humstage.app
        <Icon name="arrow-ne" size={12} className="transition-transform duration-[var(--f4)] group-hover:-translate-y-px group-hover:translate-x-px" />
      </span>
      <span className="sr-only"> ({ui.external})</span>
    </a>
  );
}
