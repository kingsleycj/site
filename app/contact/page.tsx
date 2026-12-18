import type { Metadata } from "next";
import { brief } from "@/content/brief";
import { site } from "@/content/site";
import { callSheet, contact, nav } from "@/content/ui";
import { NextCue, PageHeader, Stage } from "@/components/pages/PageHeader";
import { CallTime, EmailReveal } from "@/components/pages/CallSheet";
import { Slate } from "@/components/pages/Slate";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { Icon } from "@/components/ui/Icon";

const item = nav.find((n) => n.id === "contact")!;

export const metadata: Metadata = {
  title: item.label,
  description: `${contact.lead} ${site.contact.email}`,
  alternates: { canonical: "/contact" },
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 border-b border-seam py-6 md:grid-cols-[200px_1fr] md:gap-8">
      <dt className="label pt-1 text-steel">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** The call sheet: when, where, and how to reach him. One large action. */
export default function ContactPage() {
  const c = site.contact;
  const mail = `mailto:${c.email}?subject=${encodeURIComponent(callSheet.mailSubject)}`;
  return (
    <Stage>
      <PageHeader id="contact" lead={contact.lead} />
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_auto]">
        <dl className="border-t border-seam-strong">
          <Row label={callSheet.production}>
            <p className="text-[1.0625rem] text-silver">{callSheet.productionValue}</p>
          </Row>
          <Row label={contact.callTime}>
            <CallTime />
          </Row>
          <Row label={contact.location}>
            <p className="text-[1.0625rem] text-chrome">{contact.locationValue}</p>
            <p className="mt-1 text-silver">{contact.locationNote}</p>
          </Row>
          <Row label={contact.email}>
            <EmailReveal />
          </Row>
          <Row label={contact.channels}>
            <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              <li>
                <ExternalLink href={c.whatsapp.href} className="text-chrome hover:text-ir">
                  <span className="label mr-2 text-steel">{c.whatsapp.label}</span>
                  {c.whatsapp.value}
                </ExternalLink>
              </li>
              {c.phone.public ? (
                <li>
                  <a href={c.phone.href} className="text-chrome hover:text-ir">
                    <span className="label mr-2 text-steel">{c.phone.label}</span>
                    {c.phone.value}
                  </a>
                </li>
              ) : null}
              {c.socials.map((s) => (
                <li key={s.id}>
                  <ExternalLink href={s.href} className="text-chrome hover:text-ir">
                    <span className="label mr-2 text-steel">{s.label}</span>
                    {s.handle}
                  </ExternalLink>
                </li>
              ))}
            </ul>
          </Row>
          <Row label={contact.resume}>
            <a href={c.resume.href} download className="label-lg inline-flex items-center gap-2 text-chrome hover:text-ir">
              <Icon name="arrow-s" size={14} />
              {c.resume.label}
            </a>
          </Row>
        </dl>
        <div className="lg:sticky lg:top-10 lg:self-start">
          <Slate href="/contact/brief" className="group flex w-full items-center justify-between gap-6 rounded-sm bg-ir px-6 py-6 text-on-ir lg:w-[320px] lg:flex-col lg:items-start lg:py-8">
            <span className="flex flex-col gap-3">
              <span className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-[820] uppercase leading-[0.9] [font-stretch:120%]">{contact.write}</span>
              <span className="label">{brief.title} · {brief.stepsLabel}</span>
            </span>
            <Icon name="arrow-e" size={20} className="transition-transform duration-[var(--f4)] group-hover:translate-x-1" />
          </Slate>
          <p className="label mt-3 text-steel">
            {brief.direct}{" "}
            <a href={mail} className="text-chrome underline decoration-seam-strong underline-offset-4 hover:decoration-chrome">
              {brief.directLink}
            </a>
          </p>
        </div>
      </div>
      <NextCue from="contact" />
    </Stage>
  );
}
