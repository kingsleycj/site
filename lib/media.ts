/**
 * Server-side shaping of screens into the slim objects the reel and the board send to the client.
 * The full screens module (all alt text for every capture) never ships to the browser.
 */
// Relative imports with extensions, so the tests can load this module under plain Node.
import { openSource, reelProjects } from "../content/projects.ts";
import { clusterScreens, screens } from "../content/screens.ts";
import { videos } from "../content/videos.ts";
import type { LinkKind, Screen, StatusKind } from "../content/types.ts";

import type { Frame } from "./frame.ts";
export type { Frame } from "./frame.ts";
export { srcSet } from "./frame.ts";

const FULL_ASPECT = 3.2;

export function frame(slug: string, s: Screen): Frame {
  const name = s.file.split("/").pop()!.replace(/\.webp$/, "");
  const srcs: Frame["srcs"] = [];
  for (const w of [600, 1200]) {
    if (s.kind === "full" || w < s.width) srcs.push({ w: Math.min(w, s.width), src: `/screens/board/${slug}/w${w}/${name}.webp` });
  }
  if (s.kind !== "full") srcs.push({ w: s.width, src: s.file });
  const height = s.kind === "full" ? Math.min(s.height, Math.round(s.width * FULL_ASPECT)) : s.height;
  return { srcs, alt: s.alt, width: s.width, height, device: s.device, kind: s.kind, page: s.page, url: s.url };
}


export interface ReelItem {
  slug: string;
  name: string;
  sector: string;
  line: string;
  role?: string;
  year: string;
  period?: string;
  status: { kind: StatusKind; label: string };
  link?: { label: string; href: string; kind: LinkKind };
  /** The live feed: strongest desktop frames, anchor first. Empty for typeset plates. */
  feed: Frame[];
  /** Facts for a typeset plate when there's no strong visual. */
  plate?: string[];
  /** A silent scroll-through loop of the live site, when there is one. */
  video?: { mp4: string; webm: string };
}

/** A contract address from its explorer link, shortened: 0x0aF4…f378. */
function contract(links: { kind: LinkKind; href: string }[]): string[] {
  const addr = links.find((l) => l.kind === "contract")?.href.split("/").pop();
  return addr && /^0x[0-9a-fA-F]{40}$/.test(addr) ? [`${addr.slice(0, 6)}…${addr.slice(-4)}`] : [];
}

/** Projects whose own captures are text-heavy lead with a typeset plate instead. */
const PLATES = new Set(["gngn-token", "early-reel"]);

export function reelItems(): ReelItem[] {
  return reelProjects.map((p) => {
    const cluster = screens[p.slug] ? clusterScreens(p.slug) : [];
    const feed = PLATES.has(p.slug)
      ? []
      : cluster
          .filter((s) => s.device === "desktop" && s.kind !== "full" && (s.pick || s === cluster[0]))
          .slice(0, 5)
          .map((s) => frame(p.slug, s));
    const live = p.links.find((l) => l.kind === "live" || l.kind === "telegram" || l.kind === "extension") ?? p.links[0];
    const plate = PLATES.has(p.slug)
      ? p.early
        ? p.early.map((e) => e.name)
        : [p.stack.join(" · "), p.status.label, ...contract(p.links)]
      : undefined;
    return {
      slug: p.slug,
      name: p.name,
      sector: p.sector,
      line: p.line,
      role: p.role,
      year: p.year,
      period: p.period,
      status: { kind: p.status.kind, label: p.status.label },
      link: live ? { label: live.label, href: live.href, kind: live.kind } : undefined,
      feed,
      plate,
      video: videos[p.slug],
    };
  });
}

export interface BoardMeta {
  slug: string;
  name: string;
  sector: string;
  year: string;
  period?: string;
  role?: string;
  status: { kind: StatusKind; label: string; note: string };
  stack: string[];
  live?: { label: string; href: string };
}

export interface BoardData {
  clusters: { slug: string; name: string; frames: Frame[]; cards?: { name: string; line: string; href?: string }[] }[];
  meta: Record<string, BoardMeta>;
}

/** Everything the board needs, in reel order. */
export function boardData(): BoardData {
  const clusters = reelProjects.map((p) => ({
    slug: p.slug,
    name: p.name,
    frames: screens[p.slug] ? clusterScreens(p.slug).map((s) => frame(p.slug, s)) : [],
    cards: p.early?.map((e) => ({ name: e.name, line: e.line, href: e.href })),
  }));
  const meta: Record<string, BoardMeta> = {};
  for (const p of reelProjects) {
    const live = p.links.find((l) => l.kind === "live" || l.kind === "telegram" || l.kind === "extension");
    meta[p.slug] = {
      slug: p.slug,
      name: p.name,
      sector: p.sector,
      year: p.year,
      period: p.period,
      role: p.role,
      status: p.status,
      stack: p.stack,
      live: live ? { label: live.label, href: live.href } : undefined,
    };
  }
  return { clusters, meta };
}

export interface OpenSourceItem {
  slug: string;
  name: string;
  line: string;
  status: { kind: StatusKind; label: string };
  stack: string[];
  links: { label: string; href: string; kind: LinkKind }[];
  thumb?: Frame;
}

/** The open-source section: each entry with its strongest capture as a thumbnail. */
export function openSourceItems(): OpenSourceItem[] {
  return openSource.map((p) => {
    const first = screens[p.slug] ? clusterScreens(p.slug)[0] : undefined;
    return {
      slug: p.slug,
      name: p.name,
      line: p.line,
      status: { kind: p.status.kind, label: p.status.label },
      stack: p.stack,
      links: p.links,
      thumb: first ? frame(p.slug, first) : undefined,
    };
  });
}
