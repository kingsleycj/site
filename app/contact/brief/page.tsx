import type { Metadata } from "next";
import { brief } from "@/content/brief";
import { nav } from "@/content/ui";
import { BriefForm } from "@/components/pages/BriefForm";
import { Stage } from "@/components/pages/PageHeader";

export const metadata: Metadata = {
  title: brief.plain,
  description: brief.lead,
  alternates: { canonical: "/contact/brief" },
};

const contact = nav.find((n) => n.id === "contact")!;

/** Talkback: the intake behind every "Write to me". */
export default function BriefPage() {
  return (
    <Stage>
      <header className="settle flex flex-col gap-5 border-b border-seam pb-8">
        <p className="label flex items-center gap-3 text-steel">
          <span className="border border-seam-strong px-1.5 py-0.5 text-chrome">{contact.cue}</span>
          <span>
            {contact.label} · {brief.plain}
          </span>
        </p>
        <h1 className="display chrome-text is-swept text-[clamp(2.75rem,8vw,7.5rem)]">{brief.title}</h1>
        <p className="max-w-[38rem] text-lg leading-relaxed text-silver">{brief.lead}</p>
      </header>
      <div className="mt-10">
        <BriefForm />
      </div>
    </Stage>
  );
}
