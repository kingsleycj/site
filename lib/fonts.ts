/**
 * The only place fonts are declared. Three open-source families from GitHub, all SIL OFL 1.1
 * (licences beside the files in public/fonts), subset to Latin.
 * - Display: Hubot Sans, variable width 75–125 and weight 200–900. Width is a motion tool.
 * - Text: Mona Sans, variable weight 200–900 and optical size.
 * - Mono: Monaspace Neon, variable weight 200–800 and width 100–125.
 */
import localFont from "next/font/local";

export const display = localFont({
  src: [{ path: "../public/fonts/HubotSans-VF.woff2", weight: "200 900", style: "normal" }],
  variable: "--ff-display",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
  fallback: ["Arial Black", "Arial", "sans-serif"],
});

export const text = localFont({
  src: [{ path: "../public/fonts/MonaSans-VF.woff2", weight: "200 900", style: "normal" }],
  variable: "--ff-text",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
});

export const mono = localFont({
  src: [{ path: "../public/fonts/MonaspaceNeon-VF.woff2", weight: "200 800", style: "normal" }],
  variable: "--ff-mono",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "font-stretch", value: "100% 125%" }],
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
});

export const fontVariables = [display.variable, text.variable, mono.variable].join(" ");
