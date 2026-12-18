/** Client-safe shapes for screens. No content imports here, so nothing heavy reaches the browser. */
import type { Screen } from "@/content/types";

export interface Frame {
  /** Smallest to largest. */
  srcs: { w: number; src: string }[];
  alt: string;
  width: number;
  height: number;
  device: "desktop" | "mobile";
  kind: Screen["kind"];
  page: string;
  url: string;
}

export function srcSet(f: Frame): string {
  return f.srcs.map((s) => `${s.src} ${s.w}w`).join(", ");
}
