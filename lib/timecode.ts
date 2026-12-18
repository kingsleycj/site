/** Timecode and world clocks. Pure functions; the components own the ticking. */
import { FRAME } from "./motion.ts";

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

const formatters = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: string): Intl.DateTimeFormat {
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
    formatters.set(tz, f);
  }
  return f;
}

export function zoneParts(date: Date, tz: string): { h: number; m: number; s: number } {
  const parts = fmt(tz).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { h: get("hour") % 24, m: get("minute"), s: get("second") };
}

/** HH:MM:SS:FF at 25 fps for a time zone. */
export function timecode(date: Date, tz: string): string {
  const { h, m, s } = zoneParts(date, tz);
  const ff = Math.floor((date.getMilliseconds() % 1000) / FRAME);
  return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(ff)}`;
}

export function hhmm(date: Date, tz: string): string {
  const { h, m } = zoneParts(date, tz);
  return `${pad(h)}:${pad(m)}`;
}

/** Minutes east of UTC for a zone at a moment (handles daylight saving). */
export function offsetMinutes(date: Date, tz: string): number {
  const { h, m } = zoneParts(date, tz);
  const zoneMinutes = h * 60 + m;
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes();
  let diff = zoneMinutes - utcMinutes;
  if (diff > 720) diff -= 1440;
  if (diff < -720) diff += 1440;
  return diff;
}

/** Signed hours from the visitor's zone to another zone, e.g. +6 means "6 hours ahead of you". */
export function hoursBetween(date: Date, fromTz: string, toTz: string): number {
  return (offsetMinutes(date, toTz) - offsetMinutes(date, fromTz)) / 60;
}

export function framesSince(startMs: number, nowMs: number): number {
  return Math.max(0, Math.floor((nowMs - startMs) / FRAME));
}
