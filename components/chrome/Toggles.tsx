"use client";

import { ui } from "@/content/ui";
import { useHouseLights, useMonitor } from "@/lib/theme";
import { tick } from "@/lib/sound";
import { cn } from "@/lib/cn";

/** HOUSE LIGHTS: DOWN/UP (theme) and MONITOR: MUTED/ON (sounds). Both remembered. */
export function Toggles({ className }: { className?: string }) {
  const [lights, toggleLights] = useHouseLights();
  const [monitor, toggleMonitor] = useMonitor();
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <button
        type="button"
        onClick={toggleLights}
        aria-pressed={lights === "up"}
        title={ui.toggles.lights.hint}
        className="label group flex min-h-7 items-center justify-between gap-3 py-1.5 text-steel hover:text-chrome"
      >
        <span>{ui.toggles.lights.label}</span>
        <span className="flex items-center gap-1.5 text-silver group-hover:text-chrome" suppressHydrationWarning>
          <span aria-hidden="true" className={cn("inline-block h-[7px] w-[7px] border border-current", lights === "up" && "bg-current")} />
          {lights === "up" ? ui.toggles.lights.up : ui.toggles.lights.down}
        </span>
      </button>
      <button
        type="button"
        onClick={() => {
          toggleMonitor();
          requestAnimationFrame(tick);
        }}
        aria-pressed={monitor}
        title={ui.toggles.monitor.hint}
        className="label group flex min-h-7 items-center justify-between gap-3 py-1.5 text-steel hover:text-chrome"
      >
        <span>{ui.toggles.monitor.label}</span>
        <span className="flex items-center gap-1.5 text-silver group-hover:text-chrome" suppressHydrationWarning>
          <span aria-hidden="true" className={cn("inline-block h-[7px] w-[7px] rounded-full border border-current", monitor && "bg-current")} />
          {monitor ? ui.toggles.monitor.on : ui.toggles.monitor.muted}
        </span>
      </button>
    </div>
  );
}
