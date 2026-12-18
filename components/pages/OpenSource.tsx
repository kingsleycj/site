import { work } from "@/content/ui";
import { srcSet } from "@/lib/frame";
import type { OpenSourceItem } from "@/lib/media";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { StatusDot } from "@/components/ui/Status";
import { nobr } from "@/lib/typo";

/** Public access: work published for anyone to use, read or build on. Each entry is an anchor. */
export function OpenSource({ items }: { items: OpenSourceItem[] }) {
  const c = work.openSource;
  return (
    <section id="open-source" aria-labelledby="open-source-title" className="flex flex-col gap-8 scroll-mt-24">
      <div className="flex flex-col gap-3 border-b border-seam pb-6">
        <p className="label text-steel">{c.plain}</p>
        <h2 id="open-source-title" className="display chrome-text text-[clamp(2.25rem,5vw,4.5rem)]">
          {c.title}
        </h2>
        <p className="max-w-[36rem] text-lg leading-relaxed text-silver">{c.lead}</p>
      </div>
      <ul className="grid gap-px bg-seam md:grid-cols-3">
        {items.map((it) => (
          <li key={it.slug} id={it.slug} className="flex scroll-mt-24 flex-col bg-void">
            {it.thumb ? (
              <div className="aspect-[16/10] overflow-hidden border-b border-seam bg-graphite">
                {/* eslint-disable-next-line @next/next/no-img-element -- pre-generated variants with srcset */}
                <img
                  src={it.thumb.srcs[0].src}
                  srcSet={srcSet(it.thumb)}
                  sizes="(min-width: 768px) 30vw, 92vw"
                  alt={it.thumb.alt}
                  width={it.thumb.width}
                  height={it.thumb.height}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-top"
                />
              </div>
            ) : null}
            <div className="flex flex-1 flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-[1.5rem] font-[780] uppercase leading-none text-chrome [font-stretch:115%]">{nobr(it.name)}</h3>
                <span className="label flex shrink-0 items-center gap-2 pt-1 text-silver">
                  <StatusDot kind={it.status.kind} />
                  {it.status.label.split(" · ")[0]}
                </span>
              </div>
              <p className="text-[0.9375rem] leading-relaxed text-silver">{it.line}</p>
              <p className="label leading-relaxed text-steel">
                {c.stack}: {it.stack.join(" / ")}
              </p>
              <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-2">
                {it.links.map((l) => (
                  <ExternalLink key={l.href} href={l.href} className="label text-chrome hover:text-ir">
                    {l.kind === "source" ? work.links.source : l.kind === "live" ? `${work.links.live} ${l.label}` : work.links[l.kind]}
                  </ExternalLink>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
