import { credits, experiencePage as copy } from "@/content/experience";

/**
 * End credits: education, the award and the certificates, centred like the end of a film.
 * Each line rises into place as it scrolls into view (scroll-linked, never auto-playing);
 * a plain list without scroll-driven animation support or under reduced motion.
 */
export function Credits() {
  const lines: [string, string, string?][] = [
    [copy.creditLabels.education, credits.education.degree, `${credits.education.school} · ${credits.education.period}`],
    [copy.creditLabels.grade, credits.education.grade],
    [copy.creditLabels.award, `${credits.award.title}, ${credits.award.detail}`, `${credits.award.issuer} · ${credits.award.date}`],
    ...credits.certificates.map((c): [string, string, string] => [copy.creditLabels.certificates, c.title, c.issuer]),
  ];
  return (
    <section aria-labelledby="credits-title" className="credits">
      <h2 id="credits-title" className="label text-center text-steel">
        {copy.creditsLead} · {credits.title}
      </h2>
      <dl className="credits-list">
        {lines.map(([k, v, sub], i) => (
          <div key={i} className="credits-line">
            <dt className="label text-steel">{k}</dt>
            <dd>
              <span className="block text-[1.125rem] font-medium text-chrome">{v}</span>
              {sub ? <span className="label mt-1 block text-steel">{sub}</span> : null}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
