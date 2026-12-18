import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { nav } from "@/content/ui";
import { reelProjects as projects } from "@/content/projects";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = nav.map((n) => ({ url: `${site.url}${n.href === "/" ? "" : n.href}`, changeFrequency: "monthly" as const, priority: n.href === "/" ? 1 : 0.7 }));
  const work = projects.map((p) => ({ url: `${site.url}/work/${p.slug}`, changeFrequency: "monthly" as const, priority: p.slug === "humstage" ? 0.9 : 0.6 }));
  return [...pages, ...work];
}
