import type { NowItem } from "./types.ts";

/** On deck. October's list until the owner sends this month's; labelled as October on purpose. */
export const now = {
  title: "On deck",
  plain: "Now",
  month: "October 2026",
  stale: "Last updated October 2026. This month’s list is on its way.",
  rundown: "Rundown",
  next: "Next",
  items: [
    {
      title: "HumStage Desktop on every platform",
      body: "In October the desktop app ran on Windows and Linux, and macOS was next.",
      project: "humstage",
      since: "Since shipped: 0.2.0, 10 Dec 2026, for Windows, Mac and Linux.",
    },
    {
      title: "Choosing AI providers in VibeCraft",
      body: "Inside VibeCraft at TekAIDA: which AI service to use for what, speech-to-text, and when running our own models would cost less.",
      project: "vibecraft",
    },
    {
      title: "Building and training at HarmonyKloud",
      body: "The systems clinics depend on, keeping them dependable, and the training sessions where I learn what to fix next.",
    },
  ] satisfies NowItem[],
};
