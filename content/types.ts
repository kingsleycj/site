/**
 * Shared content types. Every word and number on the site lives in this folder;
 * components never hard-code copy.
 */

/** Honest status. Live pulses infrared; beta, devnet, testnet and building sit steady in ultraviolet; shipped is a hollow silver ring. */
export type StatusKind = "live" | "beta" | "devnet" | "testnet" | "building" | "shipped";

export interface Status {
  kind: StatusKind;
  /** Short label, e.g. "Live · Pilot", "Testnet · Base Sepolia". Always shown next to the dot. */
  label: string;
  /** One or two sentences on where it really stands. */
  note: string;
}

export type LinkKind = "live" | "source" | "download" | "contract" | "telegram" | "extension";

export interface Link {
  label: string;
  href: string;
  kind: LinkKind;
}

export interface Story {
  problem: string[];
  hardPart: string[];
  built: string[];
  standing: string[];
}

export interface EarlyItem {
  name: string;
  line: string;
  href?: string;
}

export interface Project {
  slug: string;
  name: string;
  /** One mono word for the index list: EVENTS, HEALTH, PAYMENTS… */
  sector: string;
  /** Two or three lines for the reel's description column. */
  line: string;
  /** Unknown periods stay undefined rather than guessed. */
  period?: string;
  year: string;
  role?: string;
  status: Status;
  stack: string[];
  links: Link[];
  story: Story;
  /** Only the "Early reel" collection has these. */
  early?: EarlyItem[];
  /** "open-source" projects sit in their own section on /work, not in the reel or on the board. */
  section?: "reel" | "open-source";
}

export interface Role {
  id: string;
  /** Cue number, by start date: Q1 is the first job. */
  cue: string;
  title: string;
  org: string;
  orgHref?: string;
  place: string;
  period: string;
  /** "YYYY-MM", used for the span bar on the 2022 → now scale. */
  start: string;
  end: string | null;
  current: boolean;
  /** One line for the rail when the row opens. */
  note: string;
  details: string[];
  award?: { title: string; detail: string; date: string };
  project?: string;
}

export interface ChainStep {
  id: "build" | "test" | "teach" | "listen";
  label: string;
  body: string;
}

export interface Tool {
  id: string;
  label: string;
  /** Other spellings used in project stacks that mean this tool. */
  aliases?: string[];
}

export interface ToolGroup {
  id: string;
  title: string;
  line: string;
  tools: Tool[];
}

export interface NowItem {
  title: string;
  body: string;
  project?: string;
  /** Set when the item has since been done. */
  since?: string;
}

export type ScreenKind = "frame" | "full" | "artifact";

export interface Screen {
  /** Path under /public. */
  file: string;
  page: string;
  url: string;
  device: "desktop" | "mobile";
  scheme: "dark" | "light" | null;
  kind: ScreenKind;
  width: number;
  height: number;
  alt: string;
  pick?: true;
}
