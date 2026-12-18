"use client";

import { useCallback, useSyncExternalStore } from "react";
import { VIEW_KEY } from "./views";

/**
 * House lights (theme) and the monitor (UI sounds). Dark is the default: house lights down.
 * HEAD_SCRIPT runs inline before first paint so there is no flash, and also decides whether the
 * "bars and tone" preloader plays (first visit per session, never under reduced motion).
 */
export type Lights = "down" | "up";
const LIGHTS_KEY = "house-lights";
const MONITOR_KEY = "monitor";
export const PRELOAD_KEY = "program-started";
export const RAIL_KEY = "rail";
/**
 * Temporary flag for the 3D prototypes (docs/prompts/3d-scroll-experience.md): `?depth=1` turns them
 * on for this browser, `?depth=0` turns them off. The head script sets `data-depth` on <html>.
 */
export const DEPTH_KEY = "depth-proto";

/** True when the 3D prototypes are on (client only; CSS reads `:root[data-depth]`). */
export function depthOn(): boolean {
  return typeof document !== "undefined" && document.documentElement.hasAttribute("data-depth");
}

export const HEAD_SCRIPT = `(function(){var d=document.documentElement;try{var l=localStorage.getItem("${LIGHTS_KEY}");d.setAttribute("data-theme",l==="up"?"light":"dark");d.setAttribute("data-monitor",localStorage.getItem("${MONITOR_KEY}")==="on"?"on":"off");d.setAttribute("data-rail",localStorage.getItem("${RAIL_KEY}")==="pinned"?"pinned":"tucked");var dq=/[?&]depth=([01])/.exec(location.search);if(dq){dq[1]==="1"?localStorage.setItem("${DEPTH_KEY}","on"):localStorage.removeItem("${DEPTH_KEY}")}if(localStorage.getItem("${DEPTH_KEY}")==="on")d.setAttribute("data-depth","");var p=location.pathname.split("/")[1]||"home";d.setAttribute("data-page",p);if(p==="work"&&location.pathname.split("/").length<3){var q=new URLSearchParams(location.search).get("view"),v=q==="reel"||q==="flat"||q==="volumetric"?q:localStorage.getItem("${VIEW_KEY}");if(v==="flat"||v==="volumetric")d.setAttribute("data-work-view",v)}if(!sessionStorage.getItem("${PRELOAD_KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){d.setAttribute("data-preload","")}}catch(e){d.setAttribute("data-theme","dark")}d.classList.add("js")})();`;

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const emit = () => listeners.forEach((l) => l());

const readLights = (): Lights =>
  typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "light" ? "up" : "down";
const readMonitor = (): boolean =>
  typeof document !== "undefined" && document.documentElement.getAttribute("data-monitor") === "on";

export function useHouseLights(): [Lights, () => void] {
  const lights = useSyncExternalStore(subscribe, readLights, () => "down" as Lights);
  const toggle = useCallback(() => {
    const next: Lights = readLights() === "down" ? "up" : "down";
    document.documentElement.setAttribute("data-theme", next === "up" ? "light" : "dark");
    try {
      localStorage.setItem(LIGHTS_KEY, next);
    } catch {}
    emit();
  }, []);
  return [lights, toggle];
}

export function useMonitor(): [boolean, () => void] {
  const on = useSyncExternalStore(subscribe, readMonitor, () => false);
  const toggle = useCallback(() => {
    const next = !readMonitor();
    document.documentElement.setAttribute("data-monitor", next ? "on" : "off");
    try {
      localStorage.setItem(MONITOR_KEY, next ? "on" : "off");
    } catch {}
    emit();
  }, []);
  return [on, toggle];
}

export function monitorOn(): boolean {
  return readMonitor();
}
