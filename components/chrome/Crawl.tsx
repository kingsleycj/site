import { reelProjects as projects } from "@/content/projects";
import { crawlExtra } from "@/content/ui";
import { CrawlTrack, type CrawlItem } from "./CrawlTrack";

/** Server wrapper: only names and statuses reach the browser. */
export function Crawl({ className }: { className?: string }) {
  const items: CrawlItem[] = projects.map((p) => ({
    key: p.slug,
    name: p.name,
    kind: p.status.kind,
    label: p.status.label,
    extra: crawlExtra[p.slug as keyof typeof crawlExtra],
  }));
  return <CrawlTrack items={items} className={className} />;
}
