# Prompt: three ways to view the work (Reel, Flat, Volumetric)

You are working in this repository (Kingsley Nweke's portfolio, v2 "Backstage"). Read `CLAUDE.md`, `DESIGN.md`, `components/reel/*`, `app/styles/reel.css`, `lib/media.ts`, `lib/frame.ts`, `components/board/Board.tsx`, `lib/gl/index.ts`, `lib/gl/board.ts` and `lib/board/take.ts` first. The rules in `CLAUDE.md` hold. In particular: runtime dependencies stay `next`, `react`, `react-dom` (hand-written WebGL2; `ogl` only if unavoidable, justified in `SUGGESTIONS.md`), native scroll is the source of truth, every effect has a reduced-motion version, and there's one WebGL context per page.

## The reference, studied (viki-studio.com/en/projects, 2026-12-18)

A two-column page with a Flat mode / Volumetric mode switch in the left rail. Captures and scripts from the study are in `/tmp/pw/viki/` (start with the `sheet-*.png` contact sheets). What it does:

- **Flat:** a native-scrolling column of big project cards. Each card is a horizontal scroll-snap carousel (the first slide a muted looping video, the next slide peeking in at the edge), with a footer of name, category, tiny square prev/next, a `1/7` counter (total greyed) and the year. Filters are real URLs.
- **Switch:**
  - One duration (650 ms) shared by the DOM exit and the 3D entry: the flat panel slides out by its own width (down on phones) while slabs enter from alternating lanes, half rising from below and half dropping from above, with an ease-out-quart settle.
  - The header and the thumbnail strip fade in last.
  - The inactive toggle periodically lifts and spins as a little 3D slab to invite a click (pauses on hover and focus, off under reduced motion).
- **Volumetric:**
  - A corridor of thick, rounded-bevel slabs, each with the project's poster or video on its front face, floating in alternating quadrants and turned toward the centre line.
  - The sides are tinted from the poster's average colour and shaded darker, and the scene is lit by a studio environment map. There are no shadows.
  - Only about 4 slabs are fully visible; the next 2 fade in out of fog, which is what keeps you scrolling.
  - Slabs bob gently. The camera has a narrow field of view and drifts slightly with the pointer (heavy lerp).
  - A vertical thumbnail strip on the right (active thumb full, the others 40%) acts as the index and flies the camera to a project.
- **Interaction:**
  - The wheel sets a target depth; travel follows with a critically damped smooth-damp (about 0.45 s, no overshoot). About 250 units of wheel delta move roughly one project. Touch swipes do the same.
  - Hover washes the slab toward white through a circular wipe with a noisy edge.
  - Clicking fades the scene and opens a dialog containing the same card node as Flat mode (focus trapped, Escape returns focus).
  - Filters narrow the 3D set too.
- **Mobile:** a toggle pill beside MENU, and a narrow zig-zag column of thinner slabs with swipe, no strip and no parallax. Slabs sometimes arrived late, leaving an empty scene.
- **Under the hood:** three.js and postprocessing in a 900 KB web worker (OffscreenCanvas), with the device pixel ratio capped near 4 megapixels and rendering paused when the tab is hidden.
- **Its gaps:**
  - There's no keyboard path to open a project in volumetric mode.
  - Reduced motion still keeps the float, the dolly and the videos.

Borrow the patterns and the quality: two views of one data source, one shared transition, depth with fog as the "more is coming" engine, thick lit slabs, the index strip as accessible navigation, and a nudge on the toggle. Don't take their dithered grey world, text scramble, layout numbers, quadrant pattern, button design, copy or assets.

## What to build here

A view switch on `/work` with three views of the same items (`reelItems()` from `lib/media.ts`): **Reel**, today's default 3D cylinder; **Flat**, a grid of cards; and **Volumetric**. Plain-word labels go in `content/ui.ts` (`work.views`), each with a one-line hint. The choice is remembered in `localStorage` and reflected in the URL (`/work?view=flat|volumetric`), read on the client after mount so the page stays prerendered. The home page keeps the Reel and links to the other views.

### The switch
- A segmented control in the reel header (`Reel / Flat / Volumetric`) as a radio group with arrow-key support, the current option inverted in chrome with an infrared tally edge, as the index rows are.
- The Volumetric option carries a tiny CSS-3D slab icon that turns every ~5 s while it isn't selected: preserve-3d, 10 px deep, paused on hover and focus, hidden under reduced motion. This is our version of their nudge.
- Changing view is one 16f transition (`dolly`). The outgoing view exits (Reel cards recede in z, Flat cards slide down 24 px and fade), and the incoming view enters from alternating lanes, staggered 1f per item. Text arrives last.

### Flat
- A native-scrolling grid: one column under 900 px, two above.
- Each card has:
  - a horizontal scroll-snap carousel of the product's frames (the `feed` frames, plus its video loop as the first slide where `content/videos.ts` has one, playing only while visible);
  - the next slide peeking in at the edge;
  - a footer with name, sector, honest status (dot plus word), year, square prev/next buttons and a `1 / N` counter.
- The carousel is keyboard-scrollable (a focusable list with a visually hidden "Slide 2 of 5" status).
- Clicking the card's main area opens the board with the existing take (`setTake` from the clicked slide's rect).
- Optional filters (Products, Client sites, Early work) as real links that narrow every view.

### Volumetric (the centrepiece)
- **Scene:** a dark studio, not their pale tunnel. Each product is a thick flight-case monitor slab with a rounded bevel and a 2–3% brushed-aluminium side texture. The front face is the product's first frame or video, cover-fitted and inset by the bevel. The sides are tinted from the frame's average colour and darkened (sides about ×0.6, bottoms ×0.85).
- **Light:** one soft key light from above-left, like a softbox, plus a cool rim from behind. Approximate an environment map with a procedural gradient (no HDR file needed).
- **Haze:** depth fog in near-black, so slabs emerge from haze. Under the slabs, a faint floor reflection fades at about 30% opacity.
- **Layout:** slabs alternate left and right of a centre line, with small vertical offsets, each yawed 20–35° toward the centre. Vary the spacing a little so it doesn't read as a grid. The early reel is a typeset plate slab, as in the reel.
- **Camera:** about a 30° field of view. With a fine pointer it drifts ±2° with the pointer (damped). Slabs bob a few millimetres, out of phase.
- **Scroll:** the volumetric view lives in a tall section with a pinned stage, exactly like the Reel now (`app/styles/reel.css`), so the page scrolls natively and nothing traps. Scroll progress sets a target depth. The camera follows with a critically damped smooth-damp (about 0.45 s, no overshoot) and the nearest product becomes active. About 4 slabs are clear and the next 2 fade in from the haze. After the last product, the page carries on.
- **Hover:** raycast against slab rectangles in screen space; you know their projected corners. The hovered slab's face washes toward silver through a circular wipe with a noisy edge (shader, about 0.6 s), and the cursor reads `OPEN ⏎`.
- **Index strip:** on the right, a vertical strip of thumbnails as real buttons (`aria-current` on the nearest). Clicking one scrolls the page to that product's depth. Under 1200 px it becomes a horizontal strip at the bottom.
- **Open:** click, Enter on a focused strip button, or Enter while a slab is active opens the board with the take from the slab's projected screen rect. Unlike Viki, keyboard users can always open a project.
- **Rendering:** WebGL2 on `lib/gl/`.
  - A rounded-box mesh (generate it once: 6 segments per bevel) drawn per slab with a texture and per-slab uniforms. Only the 6–8 slabs near the camera get draw calls and textures.
  - Textures come from the existing `w600`/`w1200` variants, loaded two at a time with `createImageBitmap`. Video faces upload frames from a muted `<video>` only while that slab is in the clear zone.
  - Cap the device pixel ratio so the canvas stays at or under about 4 megapixels (1.5 on phones), and stop the loop when idle, off screen or in a hidden tab (`onFrame` already sleeps).
  - A worker or OffscreenCanvas is optional. Measure first.
- **DOM layer:** labels (name and status) float under each clear slab in the DOM, positioned from the projection, so text stays real and crawlable. A visually hidden list mirrors every product with a link to its board.
- **Mobile:** a zig-zag column of thinner slabs, a swipe through native scroll, no pointer drift, the strip at the bottom. Show poster placeholders immediately, so the scene is never empty while textures load.

### Fallbacks
- **Reduced motion:** no dolly easing (snap to each product's depth), no bob, no video, no switch transition. Volumetric becomes a static staircase of slabs (CSS 3D, no WebGL), one per product, with the same strip and open behaviour.
- **No WebGL2, or a weak GPU** (fewer than 4 cores or the `saveData` hint): the same CSS-3D static staircase.
- **Forced colours:** Flat only, and the switch hides Volumetric.

## Acceptance

- All three views show the same products in the same order, with the same honest status, the same filters and the same way to open the board.
- Volumetric at 1440×900 on an M1 holds 60 fps while scrolling (performance trace: no long tasks over 50 ms; no layout in the scroll path). Initial JS for `/work` grows by at most 8 KB gzipped; the WebGL scene is a dynamic import loaded only when Volumetric is chosen.
- Keyboard: the switch with arrows, Flat carousels with Tab and arrows, the Volumetric strip with Tab and Enter. A screen reader hears the product name and status for the active slab (polite live region).
- Lighthouse on `/work`: performance at least 85 mobile and 95 desktop, everything else 100; CLS 0 when switching views.
- Screenshots of each view at 1440×900, 1024×768 and 390×844, plus frame sequences of the switch in both directions, shown to the owner before calling it done.
- `npm run check` passes; add tests that every view gets the same item list and that `?view=` values are validated.

Record cuts, deviations and anything still unconfirmed in `SUGGESTIONS.md`.
