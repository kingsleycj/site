import { site } from "@/content/site";

/** Structured data: a Person who works for HumStage. */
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
    worksFor: { "@type": "Organization", name: site.humstage.name, url: site.humstage.href },
    alumniOf: { "@type": "CollegeOrUniversity", name: "Enugu State University of Science and Technology" },
    sameAs: site.contact.socials.map((s) => s.href),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
