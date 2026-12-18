import Link from "next/link";
import { home } from "@/content/ui";
import { Icon } from "@/components/ui/Icon";
import { Stage } from "./PageHeader";

/** The home page's last cue: a brief, plainly asked for. */
export function ContactCue() {
  return (
    <Stage>
      <section aria-labelledby="contact-cue" className="contact-cue mt-10 grid gap-8 border-t border-seam pt-10 md:grid-cols-[1fr_auto] md:items-end">
        <div className="flex flex-col gap-4">
          <p className="label text-steel">{home.contactCue.kicker}</p>
          <h2 id="contact-cue" className="display chrome-text text-[clamp(2.5rem,7vw,6rem)]">
            {home.contactCue.title}
          </h2>
          <p className="max-w-[34rem] text-lg leading-relaxed text-silver">{home.contactCue.line}</p>
        </div>
        <Link href="/contact/brief" className="label-lg group inline-flex items-center gap-3 self-start rounded-sm bg-ir px-5 py-4 text-on-ir md:self-end">
          {home.contactCue.action}
          <Icon name="arrow-e" className="transition-transform duration-[var(--f4)] group-hover:translate-x-0.5" />
        </Link>
      </section>
    </Stage>
  );
}
