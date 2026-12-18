import Link from "next/link";
import { reelProjects as projects } from "@/content/projects";
import type { Project } from "@/content/types";
import { nav, story, work } from "@/content/ui";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { Status } from "@/components/ui/Status";
import { cn } from "@/lib/cn";
import { nobr } from "@/lib/typo";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The case story: name, honest status, period, role, links, then the problem, the hard part,
 * what I built and where it stands. Server-rendered, so it reads without JavaScript and without
 * the board; the board's info sheet shows the same thing.
 */
export function CaseStory({ project: p, level = "h1", compact = false }: { project: Project; level?: "h1" | "h2"; compact?: boolean }) {
  const H = level;
  const Sub = level === "h1" ? "h2" : "h3";
  const i = projects.findIndex((x) => x.slug === p.slug);
  const sections = [
    ["problem", story.sections.problem, p.story.problem],
    ["hardPart", story.sections.hardPart, p.story.hardPart],
    ["built", story.sections.built, p.story.built],
    ["standing", story.sections.standing, p.story.standing],
  ] as const;
  return (
    <article className={cn("case", compact && "case-compact")} aria-labelledby={`case-${p.slug}-${level}`}>
      <header className="flex flex-col gap-5 border-b border-seam pb-8">
        <p className="label flex items-center gap-3 text-steel">
          <span className="border border-seam-strong px-1.5 py-0.5 text-chrome">{nav[1].cue}</span>
          <span>
            {work.plain} · {pad(i + 1)} / {pad(projects.length)} · {p.sector}
          </span>
        </p>
        <H id={`case-${p.slug}-${level}`} className={cn("display chrome-text is-swept", compact ? "text-[clamp(2.25rem,4vw,3.5rem)]" : "text-[clamp(2.75rem,8vw,7rem)]")}>
          {p.name}
        </H>
        <p className={cn("max-w-[40rem] leading-relaxed text-silver", compact ? "text-base" : "text-lg")}>{nobr(p.line)}</p>
        <dl className="case-meta">
          <div>
            <dt className="label text-steel">{story.status}</dt>
            <dd>
              <Status status={p.status} className="text-chrome" />
              <p className="mt-2 text-[0.9375rem] leading-snug text-silver">{p.status.note}</p>
            </dd>
          </div>
          {p.period ? (
            <div>
              <dt className="label text-steel">{story.period}</dt>
              <dd className="label-lg text-chrome">{p.period}</dd>
            </div>
          ) : null}
          {p.role ? (
            <div>
              <dt className="label text-steel">{story.role}</dt>
              <dd className="text-[0.9375rem] text-silver">{p.role}</dd>
            </div>
          ) : null}
          {p.links.length ? (
            <div>
              <dt className="label text-steel">{story.sections.links}</dt>
              <dd className="flex flex-col gap-1.5">
                {p.links.map((l) => (
                  <ExternalLink key={l.href} href={l.href} className="label-lg text-chrome hover:text-ir">
                    {l.kind === "live" ? l.label : `${work.links[l.kind]}: ${l.label}`}
                  </ExternalLink>
                ))}
              </dd>
            </div>
          ) : null}
        </dl>
      </header>

      {p.early ? (
        <section className="case-section">
          <Sub className="label text-steel">{story.sections.early}</Sub>
          <ul className="grid gap-px bg-seam sm:grid-cols-2">
            {p.early.map((e) => (
              <li key={e.name} className="bg-void p-5">
                <p className="font-display text-[1.5rem] font-[760] uppercase leading-none text-chrome [font-stretch:115%]">{e.name}</p>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-silver">{e.line}</p>
                {e.href ? (
                  <ExternalLink href={e.href} className="label mt-3 text-chrome hover:text-ir">
                    {work.links.source}
                  </ExternalLink>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        sections.map(([key, title, paras], n) => (
          <section key={key} className="case-section">
            <Sub className="label flex gap-3 text-steel">
              <span className="text-chrome">{pad(n + 1)}</span>
              {title}
            </Sub>
            <div className="flex max-w-[42rem] flex-col gap-4">
              {paras.map((t) => (
                <p key={t} className={cn("leading-relaxed text-silver", compact ? "text-[0.9375rem]" : "text-[1.0625rem]")}>
                  {nobr(t)}
                </p>
              ))}
            </div>
          </section>
        ))
      )}

      {p.stack.length ? (
        <section className="case-section">
          <Sub className="label text-steel">{story.sections.stack}</Sub>
          <p className="label-lg leading-relaxed text-silver">{p.stack.join(" / ")}</p>
        </section>
      ) : null}

      {!compact ? (
        <nav aria-label={story.sections.related} className="case-section">
          <p className="label text-steel">{story.sections.related}</p>
          <ul className="grid gap-px bg-seam sm:grid-cols-2">
            {[projects[(i - 1 + projects.length) % projects.length], projects[(i + 1) % projects.length]].map((x) => (
              <li key={x.slug} className="bg-void">
                <Link href={`/work/${x.slug}`} className="group flex items-center justify-between gap-4 p-5">
                  <span className="flex flex-col gap-1.5">
                    <span className="label text-steel">{x.sector}</span>
                    <span className="font-display text-[1.5rem] font-[760] uppercase leading-none text-chrome [font-stretch:115%]">{x.name}</span>
                  </span>
                  <Status status={x.status} short className="text-silver" />
                </Link>
              </li>
            ))}
          </ul>
          <Link href={`/work#${p.slug}`} className="label mt-4 inline-flex text-steel hover:text-chrome">
            ← {story.back}
          </Link>
        </nav>
      ) : null}
    </article>
  );
}
