import type { Metadata } from "next";
import Link from "next/link";
import { now } from "@/content/now";
import { getProject, projectHref } from "@/content/projects";
import { nav } from "@/content/ui";
import { NextCue, PageHeader, Stage } from "@/components/pages/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { StatusDot } from "@/components/ui/Status";

const item = nav.find((n) => n.id === "now")!;

export const metadata: Metadata = {
  title: item.label,
  description: now.items.map((i) => i.title).join(". "),
  alternates: { canonical: "/now" },
};

/** On deck: a short rundown, the first item cued as NEXT. Dated honestly. */
export default function NowPage() {
  return (
    <Stage>
      <PageHeader id="now" lead={now.stale} />
      <section aria-labelledby="rundown" className="mt-10">
        <h2 id="rundown" className="label mb-4 flex items-center justify-between text-steel">
          <span>{now.rundown}</span>
          <span className="text-silver">{now.month}</span>
        </h2>
        <ol className="border-t border-seam-strong">
          {now.items.map((it, i) => {
            const p = it.project ? getProject(it.project) : undefined;
            return (
              <li key={it.title} className="grid gap-4 border-b border-seam py-7 md:grid-cols-[120px_1fr_auto] md:gap-8">
                <p className="label flex items-center gap-2">
                  {i === 0 ? (
                    <span className="bg-ir px-1.5 py-0.5 text-on-ir">{now.next}</span>
                  ) : (
                    <span className="border border-seam-strong px-1.5 py-0.5 text-steel">{String(i + 1).padStart(2, "0")}</span>
                  )}
                </p>
                <div className="flex max-w-[42rem] flex-col gap-2">
                  <h3 className="text-[1.375rem] font-medium leading-tight text-chrome">{it.title}</h3>
                  <p className="text-[1.0625rem] leading-relaxed text-silver">{it.body}</p>
                  {it.since ? <p className="label mt-1 text-silver">{it.since}</p> : null}
                </div>
                {p ? (
                  <Link href={projectHref(p.slug)} className="label inline-flex items-center gap-2 self-start text-chrome hover:text-ir">
                    <StatusDot kind={p.status.kind} />
                    {p.name}
                    <Icon name="arrow-e" size={12} />
                  </Link>
                ) : null}
              </li>
            );
          })}
        </ol>
      </section>
      <NextCue from="now" />
    </Stage>
  );
}
