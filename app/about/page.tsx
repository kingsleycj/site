import type { Metadata } from "next";
import { about } from "@/content/about";
import { nav } from "@/content/ui";
import { NextCue, PageHeader, Stage } from "@/components/pages/PageHeader";
import { Teleprompter } from "@/components/pages/Teleprompter";
import { ExternalLink } from "@/components/ui/ExternalLink";

const item = nav.find((n) => n.id === "about")!;

export const metadata: Metadata = {
  title: item.label,
  description: about.prompter[0].join(" "),
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <Stage>
      <PageHeader id="about" />
      <Teleprompter paragraphs={about.prompter} />

      <section aria-labelledby="facts" className="grid gap-6 border-t border-seam pt-10">
        <h2 id="facts" className="sr-only">
          {item.label}
        </h2>
        <dl className="grid gap-px bg-seam sm:grid-cols-2 lg:grid-cols-4">
          {about.facts.map((f) => (
            <div key={f.label} className="flex flex-col gap-2 bg-void p-5">
              <dt className="label text-steel">{f.label}</dt>
              <dd className="text-[1.0625rem] text-chrome">
                {f.href ? (
                  <ExternalLink href={f.href} className="hover:text-ir">
                    {f.value}
                  </ExternalLink>
                ) : (
                  f.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="notes" className="mt-24 grid gap-8 lg:grid-cols-[1fr_1.6fr]">
        <div className="flex flex-col gap-3">
          <p className="label text-steel">{about.notesPlain}</p>
          <h2 id="notes" className="display chrome-text text-[clamp(2rem,4.5vw,3.75rem)]">
            {about.notesTitle}
          </h2>
        </div>
        <ol className="flex flex-col">
          {about.notes.map((n, i) => (
            <li key={n} className="flex items-baseline gap-5 border-b border-seam py-4 first:border-t">
              <span className="label w-8 shrink-0 text-ir">N{i + 1}</span>
              <span className="text-[1.125rem] leading-snug text-silver">{n}</span>
            </li>
          ))}
        </ol>
      </section>
      <NextCue from="about" />
    </Stage>
  );
}
