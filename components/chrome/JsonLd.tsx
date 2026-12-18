import { site } from "@/content/site";
import { roles } from "@/content/experience";

/** Structured data: a Person, with the places he works now. */
export function JsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.name,
    jobTitle: "Software Engineer",
    url: site.url,
    image: `${site.url}${site.photo.poster}`,
    email: `mailto:${site.contact.email}`,
    address: { "@type": "PostalAddress", addressLocality: site.location.city, addressCountry: "NG" },
    worksFor: roles
      .filter((r) => r.current)
      .map((r) => ({ "@type": "Organization", name: r.org, ...(r.orgHref ? { url: r.orgHref } : {}) })),
    alumniOf: { "@type": "CollegeOrUniversity", name: "Enugu State University of Science and Technology" },
    sameAs: site.contact.socials.map((s) => s.href),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
