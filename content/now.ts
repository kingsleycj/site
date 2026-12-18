import type { NowItem } from "./types.ts";

/** On deck. October's list until the owner sends this month's; labelled as October on purpose. */
export const now = {
  title: "On deck",
  plain: "Now",
  month: "October 2026",
  stale: "Last updated October 2026. This month’s list is on its way.",
  items: [
    {
      title: "HumStage Desktop on every platform",
      body: "In October the desktop app ran on Windows and Linux, and macOS was next.",
      project: "humstage",
      since: "Since shipped: 0.2.0, 10 Dec 2026, for Windows, Mac and Linux.",
    },
    {
      title: "Provider routing in VibeCraft",
      body: "Inside VibeCraft at TekAIDA: routing between model providers, transcription, and the cost of self-hosting against paying per token.",
      project: "vibecraft",
    },
    {
      title: "DojoPay’s escrow, on chain",
      body: "Taking the Anchor escrow program from written and unit-tested to deployed, so custody of task funds moves on chain.",
      project: "dojopay",
    },
    {
      title: "Backend and training at HarmonyKloud",
      body: "The endpoints practices depend on, the reliability work behind them, and the training sessions where I learn what to fix next.",
    },
  ] satisfies NowItem[],
};
