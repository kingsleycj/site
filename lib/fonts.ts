/**
 * The only place fonts are declared. Three open-source families from GitHub, all SIL OFL 1.1
 * (licences beside the files in public/fonts), subset to Latin.
 * Each is limited to the axis ranges the site uses, which keeps all three near 150 KB together.
 * - Display: Hubot Sans, width 75–125 (a motion tool) and weight 700–850.
 * - Text: Mona Sans, weight 400–600 and optical size.
 * - Mono: Monaspace Neon, weight 400–520.
 */
import localFont from "next/font/local";

export const display = localFont({
  src: [{ path: "../public/fonts/HubotSans-VF.woff2", weight: "700 850", style: "normal" }],
  variable: "--ff-display",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
  fallback: ["Arial Black", "Arial", "sans-serif"],
});

export const text = localFont({
  src: [{ path: "../public/fonts/MonaSans-VF.woff2", weight: "400 600", style: "normal" }],
  variable: "--ff-text",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
});

export const mono = localFont({
  src: [{ path: "../public/fonts/MonaspaceNeon-VF.woff2", weight: "400 520", style: "normal" }],
  variable: "--ff-mono",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
});

export const fontVariables = [display.variable, text.variable, mono.variable].join(" ");
