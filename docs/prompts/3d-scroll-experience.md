# Prompt: realistic 3D viewpoints and a scroll that keeps promising more

You are working in this repository (Kingsley Nweke's portfolio, v2 "Backstage": a broadcast control room in black and silver). Read `CLAUDE.md`, `DESIGN.md`, `PRODUCT.md`, `docs/rebuild-prompt.md` (the original brief) and the files named below before you write code.

## The goal

Give the site real depth: camera moves, parallax, lighting and physical-feeling objects, so each scroll reveals a new "set" and the visitor keeps scrolling to see what the next one holds. The idea stays the same throughout: the visitor walks from the stage, through the control room, to the racks behind it. Depth must serve the story and the content. It never hides text, never traps scroll, and never costs the phone in Lagos its first paint.

## Constraints that don't move

- Runtime dependencies stay `next`, `react`, `react-dom`. WebGL is hand-written WebGL2 on the helper in `lib/gl/`. If that becomes unworkable for a specific surface, `ogl` is the only permitted addition; justify it in `SUGGESTIONS.md`. No three.js, GSAP, Lenis or physics libraries.
- One WebGL context per page at most; the home page already has one (the projection), and the board has its own on `/work/<slug>`. Prefer CSS 3D (perspective, preserve-3d, transforms) for anything made of DOM text, so it stays selectable, accessible and crawlable.
- Native document scroll is the source of truth (see how the reel now pins its stage in a tall section in `components/reel/Reel.tsx` and `app/styles/reel.css`). Scroll-driven effects use CSS scroll-driven animations (`animation-timeline: view()/scroll()`) where supported, with a passive scroll listener plus rAF as the fallback. Never call `preventDefault` on wheel.
- Budgets (from the brief): LCP under 2.0 s on simulated 4G for `/`; CLS 0; Lighthouse at least 85 mobile and 95 desktop for performance, 100 for accessibility, best practices and SEO. Measure before and after with the same setup (`docs/capture/README.md` explains the scratch Playwright and Lighthouse setup in `/tmp/pw`).
- Every effect has a reduced-motion version that conveys the same information statically, decided by media query or after mount. Coarse pointers and small screens get lighter versions, never broken ones.
- The palette ratio holds (about 80% black, 17% silver, 3% accent). Light in 3D is silver and white. Infrared stays for "live" and the one action, ultraviolet for "in progress".

## Where depth earns its place (the analysis)

Work through these in order. Each names the files involved and what "realistic" means there.

1. **The stage becomes a volume** (`components/stage/*`, `lib/gl/projection.ts`, `scripts/poster.mjs`).
   - Turn the dithered portrait into a shallow point field. Derive depth from a smoothed luminance and alpha map: nose and cheekbones forward, edges back. The dots then sit at slightly different depths.
   - The camera yaws ±4° and pitches ±2° with the pointer, critically damped. That's parallax that proves it's 3D without being a toy.
   - Add a projector beam: a faint volumetric cone from behind the visitor, with slow dust motes caught in the follow spot. Raymarch a few steps in the same fragment pass, or use a separate additive quad, and keep it under 1 ms a frame.
   - As the visitor scrolls out of the hero, dolly the camera back and up. The beam narrows and the dots loosen, then gather into the first reel monitor, so the stage visibly hands the visitor to the work.
   - The poster stays the LCP image.
2. **The hand-off from stage to reel** (`app/page.tsx`, `components/reel/Reel.tsx`).
   - Make the first 30–40 vh of the reel section a scroll-scrubbed transition. The reel's monitors fly in from depth (translateZ from about −1200 px), rotating into their cylinder.
   - The background name rises like a set piece being flown in from the grid.
   - Reverse cleanly when scrolling back up.
3. **The reel as a real monitor wall** (`components/reel/*`, `app/styles/reel.css`).
   - Drive the cylinder from **continuous** scroll progress (fractional index), not only the rounded active index, so it turns with your fingers. The rounded index still decides the caption, the index and the live feed.
   - Give each monitor a physical bezel with depth: a CSS 3D box, 6–10 px deep, with edge faces in graphite and a 1 px top highlight.
   - Add a moving specular sheen on the glass that follows the pointer, and a soft reflection on a glossy floor plane below the wall: a mirrored, faded copy using `-webkit-box-reflect` or a flipped duplicate with a gradient mask.
   - Neighbours get a real depth-of-field look: `filter: blur()` scaled by |offset|, capped at 3 px and off on coarse pointers.
4. **The board as a tabletop** (`components/board/Board.tsx`, `lib/gl/board.ts`, `lib/board/layout.ts`).
   - When zoomed out below about 0.4, tilt the world plane up to 35° with a perspective camera, so the body of work reads like a lit table of contact sheets.
   - Cluster plates float above their tiles with parallax: a small z offset, rendered in the DOM layer with a matching projection.
   - Flights between clusters arc (the camera rises mid-flight and settles) instead of sliding flat.
   - Tiles receive a soft directional light and a contact shadow, as a shader term, not more geometry.
5. **Experience as a rack** (`components/pages/CueSheet.tsx`, `SignalChain.tsx`, `Credits.tsx`).
   - Cue rows slide into a 3D equipment rack as they enter view: rotateX from 70° to 0° around their top edge, staggered by a frame.
   - The signal chain's nodes become rack units with depth, and the return feed becomes a cable that hangs in front of them with real sag. Draw it as an SVG path with a parallax offset tied to scroll, with a shadow.
   - The end credits roll on a slight backward tilt, like a crawl seen from the audience.
6. **Toolkit as a patch panel you could touch** (`components/pages/PatchBay.tsx`).
   - Tilt the bay 8–12° on a desktop, like a rack panel seen from a chair.
   - Jacks get bevelled sockets (layered radial gradients with a lit rim).
   - Cords hang with a verlet-integrated sag, about 20 points per cord, settling under gravity and swinging slightly when a tool lights up. Simulate only the lit cords; the rest are static curves.
7. **About as a real teleprompter** (`components/pages/Teleprompter.tsx`).
   - Behind the reading band, show the glass: a beam-splitter plane at 45° that carries a faint mirrored reflection of the current line.
   - Add a hood edge that gives the band depth. Text stays real DOM text.
8. **Contact as a slate** (`app/contact/page.tsx`, `components/pages/BriefForm.tsx`).
   - The "Write to me" action becomes a production slate: the clapper stick hinges closed on press (rotateZ), with the sound it makes when the monitor is on.
   - Talkback's five steps sit as cards on a shallow 3D carousel that turns one step at a time. Each step's fields stay a normal focus order, and the carousel is purely visual.
9. **The 404 as a CRT** (`app/not-found.tsx`): curved glass (a barrel-distorted CSS mask or a tiny WebGL pass), scanlines and a frozen test pattern with a phosphor afterglow.

## "Expect more with each scroll": the pacing system

- **Chapters with a timecode scrubber:** a thin vertical timecode on the right edge (desktop) shows the visitor's position through the page as programme time, with chapter markers (Stage, Reel, Next cue). It ticks as you scroll.
- **Always show a glimpse of the next set:** the bottom 10–15% of each section reveals the next one in perspective (lower, further back, slightly dimmed), and it rises into place as you arrive. Every section therefore ends with a reason to keep going.
- **Earned reveals:** the next element appears exactly when the current one has finished its move, never all at once. Use frame staggers from `lib/motion.ts`.
- **Next cue** (`components/pages/PageHeader.tsx`, `NextCue`): the next page's title enters as a set flown in from above, with its first screenshot or object visible in depth behind it.

## How to execute

1. **Prototype before production.** For each surface, build the smallest version behind a temporary flag and capture it at 1440×900 and 390×844 (screenshots plus a short frame sequence). Present the stage volume, reel monitor wall and board tabletop to the owner before polishing the rest.
2. **Phase it.** Do the stage and the hand-off, then the reel, then the board, then the content pages, then the pacing system. Commit only at the end of each finished phase (the owner's rule: big milestones, no attribution lines, never push).
3. **Measure every phase:** Lighthouse mobile and desktop on `/` and `/work/humstage`, a 10-second performance trace while scrolling at 4× CPU throttle (no long tasks over 50 ms, no forced layouts in scroll handlers), and the overflow probe at 390, 768, 1024, 1440 and 1920.
4. **Fallbacks are part of done:** reduced motion, no WebGL, coarse pointer, forced colours. Each one shows the same content, statically.
5. **Write it down:** update `DESIGN.md` (Motion and Surfaces) and `SUGGESTIONS.md` with what you built, what you cut and why.

## Acceptance

- Each of the nine surfaces either ships its 3D treatment or is explicitly deferred in `SUGGESTIONS.md` with a reason.
- Scrolling from the top of `/` to the contact cue reads as one continuous camera journey on a desktop, and as a lighter, still-layered journey on a phone.
- Budgets met (numbers above), `npm run check` passes, keyboard and screen reader paths unchanged, no text rendered into canvas that isn't also in the DOM.
