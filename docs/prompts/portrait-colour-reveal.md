# Prompt: the portrait's colour reveal

You are working in this repository (Kingsley Nweke's portfolio, v2 "Backstage"). Read `CLAUDE.md`, `DESIGN.md`, `lib/gl/projection.ts`, `components/stage/Projection.tsx`, `components/stage/StageHero.tsx`, `scripts/poster.mjs` and `lib/bayer.ts` before writing code. The rules in `CLAUDE.md` hold: no new runtime dependencies, every effect has a reduced-motion version, CSS media queries or after-mount decisions only (never branch server markup on motion), LCP and CLS budgets stay where they are.

## What to build

The home page portrait is currently a black-and-white projection: a Bayer 8×8 ordered dither of silver dots, drawn by a WebGL2 shader over a pre-rendered poster. A follow spot resolves the dots toward the continuous-tone photo.

Make the portrait **slowly and deliberately turn from the black-and-white projection into the full-colour photograph, hold, and later turn back**, so a visitor who lingers sees the person behind the projection. It must feel crafted, like a projectionist bringing up the colour channel on a lamp that is warming, never like a crossfade between two JPEGs.

## The material

- `public/images/kingsley-dark.png` (896×1200) is the black-and-white cut-out the projection uses.
- `public/images/kingsley-colored.png` (960×1280) is the same photo in colour, also a transparent cut-out.
- They are registered: at the same size their alpha silhouettes overlap 99.6% with no offset (measured 2026-12-18). Keep a test that fails if a future replacement breaks this (an IoU check above 0.98 in `tests/`).
- The colour photo is graded naturally; the dark one is crushed (face luminance roughly 0.15–0.7). Before animating, **tone-match**: in `scripts/poster.mjs`, produce `public/images/projection/colour.webp` (672×900, alpha, sRGB, about 60 KB or less) whose luminance curve matches the tone-mapped `photo.webp`, so the midpoint of the transition is a believable desaturated photo, not a brightness jump. Write the grading curve down in the script.

## The transition (design it, then build it)

The reveal has three layers, which can run together:

1. **Lamp warm-up (luminance):** the dots stay put but grow, overlap and close into continuous tone, driven by a threshold ramp over the existing Bayer cells. That's the dither "melting" into a photograph.
2. **Colour bloom (chroma):** colour arrives through the image, not across it. Use a field that rises from the face outward, with the eyes, then the skin, then the shirt. Build it from distance to a face centre in uv (the eyes sit around x 0.46, y 0.36 of the portrait) plus low-frequency noise, so the front of the bloom is organic. Saturation ramps from 0 to 1 as the field passes each pixel, with a soft edge of about 6% of the portrait height.
3. **Registration (optional, the signature touch):** for the first 20–30% of the bloom, offset the red and blue channels by a few pixels along a shallow diagonal, then bring them into register. It should read like colour separations landing on press. Keep it under 6 px at 1× and off entirely under reduced motion.

The return reverses the order: colour drains from the edges inward toward the eyes, then the photograph breaks back into dots (threshold ramp down). The last thing to lose colour is the face.

Timing (in frames at 25 fps; use `lib/motion.ts`):
- The reveal takes about 60f (2.4 s) with `dolly` easing on the global progress and `settle` on each pixel's local ramp. Hold in colour for 150–200f (6–8 s). The return takes about 72f (2.9 s). Rest in black-and-white for 300f or more (12 s) before the next cycle.
- The first reveal waits until the page is idle and at least 2.5 s after the preloader, so it never competes with first paint or the name's arrival.
- Hover or focus on the portrait (or the name) starts the reveal at once and holds colour while the pointer stays. Leaving it lets the cycle resume.
- The follow spot keeps working in both states: in the projection state it reveals colour inside the spot (a small, curious preview); in the colour state it adds a faint warm highlight.
- Pause entirely when the portrait is off screen (IntersectionObserver) or the tab is hidden. Resume where it left off.

## Implementation notes

- **Shader** (`lib/gl/projection.ts`): add a third texture (`uColour`, loaded after idle, never on the critical path) and uniforms `uChroma` (0–1 global progress), `uMelt` (0–1 dot-to-photo progress) and `uReg` (registration offset in px). Compute per-pixel local progress from the bloom field and the global progress. Keep premultiplied alpha correct at the silhouette edge (no fringe). Keep the light theme working: there the projection is a negative, but the colour state must show true colour, so blend from the negative toward the positive colour image.
- **Driver:** a small state machine in the Projection component: `rest → revealing → colour → returning → rest`, plus `hover` interrupts. Express timings in frames. One rAF loop: it already exists (`onFrame` in `lib/gl/index.ts`) and must keep sleeping when nothing changes.
- **Poster fallback** (no WebGL, coarse pointers, reduced data): stack a second `<img>` (the colour WebP, `loading="lazy"`, `decoding="async"`) over the poster and reveal it with the existing halftone mask utility (`.halftone-in` in `app/globals.css`) growing from the face. Use a radial mask, not opacity alone. Same timings, transforms and masks only.
- **Reduced motion:** no automatic cycle and no registration. A visible, labelled control ("Colour", next to the portrait, keyboard-operable) switches between the two states with an 8f crossfade. Under `forced-colors`, show the black-and-white poster only.
- **Phones:** the WebGL projection is off on coarse pointers (battery). Use the poster fallback with a slower cycle, start only after the portrait has been in view for 2 s, and stop after two cycles.
- **Copy:** the control's label and any hint live in `content/ui.ts` (`home`), in the site's voice.

## Acceptance

- At 1440×900 on an M1 the reveal holds 60 fps (Chrome performance panel: no long tasks over 50 ms, no layout during the cycle). On a throttled mid-range Android profile the fallback holds at least 50 fps.
- LCP is still the poster at first paint; CLS stays 0; initial JS for `/` doesn't grow beyond 2 KB gzipped (the colour logic lives in the lazily loaded projection module).
- Screenshots of keyframes at 0%, 25%, 50%, 75% and 100% of the reveal, and the same for the return, in both house-lights themes, look intentional at every frame: no brightness pop, no colour fringe at the silhouette, no flicker. Show them to the owner before calling it done.
- Reduced motion: no automatic change; the control works with the keyboard and a screen reader announces the state.
- `npm run check` passes, including the new alignment test.

Record anything you couldn't do or chose differently in `SUGGESTIONS.md`.
