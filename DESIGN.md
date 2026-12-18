# DESIGN.md — v2 "Backstage"

Backend is backstage. Stage crew wear black so the audience never sees them, and the show still runs. The site is a broadcast control room in black and silver, with two accents from just outside the visible spectrum.

## Colour (app/globals.css)

| Token | Dark (house lights down, default) | Light (up) | Job |
|---|---|---|---|
| `--void` | `#050506` | `#E7E8EA` | page |
| `--satin` | `#0B0B0D` | `#EEEFF1` | rail, bars |
| `--carbon` | `#111215` | `#F4F5F6` | raised panels, sheets |
| `--graphite` | `#1A1B1F` | `#FFFFFF` | cards, hover |
| `--seam` / `--seam-strong` | `#1F2024` / `#2B2D32` | `#D3D5D9` / `#B9BCC2` | hairlines |
| `--steel` | `#81878F` | `#50555D` | labels, muted text |
| `--silver` | `#BFC4CC` | `#2A2D33` | body |
| `--chrome` | `#E9EBEE` | `#0B0C0E` | headings |
| `--ir` | `#FF4A1C` | `#B02E0C` | live, tally, the one action |
| `--uv` | `#8B6BFF` | `#5A3FD6` | standby: beta, devnet, testnet, building |
| `--on-ir` | `#050506` | `#FFFFFF` | text on infrared |

Every text pair passes WCAG AA on every surface (tests/contrast.test.ts). Steel was lifted from the brief's `#7C828B` to `#81878F` to clear 4.5:1 on graphite.

Status: live = infrared dot with a 1 Hz pulse · beta/devnet/testnet/building = ultraviolet, steady · shipped = hollow silver ring. Always with its word.

## Type (lib/fonts.ts)
- **Hubot Sans** variable, width 75–125, weight 200–900. Display only: uppercase, width 112–125, weight 720–820, chrome. Width is a motion tool (the name breathes; reel names squeeze 75 → 125).
- **Mona Sans** variable, weight 200–900, optical size. Body 16–18px, 1.5 line height.
- **Monaspace Neon** variable. Labels, timecode, HUD: uppercase 11–12px, +0.04em, tabular figures (`label`, `label-lg` utilities).
- Chrome type (`chrome-text`): a metal gradient with a hard horizon and a specular band that sweeps on hover and on arrival. Solid chrome in the light theme and under forced colours.
- All Latin-subset woff2, OFL 1.1, licences in `public/fonts/`.

## Materials
- **Grille**: the page is perforated metal, a 2px dot at 8px pitch, lit within ~280px of the pointer and swept by an idle light every ~12s (`components/chrome/Grille.tsx`, transforms only). Static on touch and reduced motion.
- **Brushed** (`brushed`): a 2–3% horizontal noise on the rail edge, tiles, plates and HUD.
- **Gloss** (`gloss`): a 1px top highlight and a cursor-following sheen on cards.
- Radii 0–4px. Hairlines, not boxes.

## Motion (lib/motion.ts, mirrored as CSS variables)
Frames at 25 fps: 4f 160ms micro · 8f 320ms UI · 12f 480ms panels · 16f 640ms page and take · 24f 960ms camera · 36f max (preloader). Easing: `dolly` (.65,0,.35,1) for camera and page moves, `settle` (.16,1,.3,1) for arrivals, `cut` = steps(1). No bounce.

Signature moves: the **cut** (one-frame infrared hairline, then content settles 8px over 8f) · **halftone dissolve** for DOM images, **dither dissolve** in WebGL · the **take** (reel card grows into the board's anchor tile, FLIP, 16f) · **specular sweep** · **width breath** · **ticks** (timecode at 25 fps; scramble only for the email, ≤8f) · **tally pulse**.

Reduced motion: no preloader, poster instead of the shader, reel as a static list, board as the list view, crawl static, cursor without lag, no breath, teleprompter as a column, steady tally dots.

**Depth** (`app/styles/depth.css`, plus the pieces named under Surfaces): the visitor walks from the stage, through the control room, to the racks behind it. Camera moves are pure functions of scroll position, so they reverse cleanly. Scroll-driven CSS (`animation-timeline: view()`) wherever the move belongs to one element; a passive scroll listener plus one rAF where JavaScript needs the geometry (the reel, the hand-off). Frame callbacks only write; scroll position is read in the listener. Text that is still arriving is dimmed with `brightness()`, never opacity, so it keeps its tested contrast. Light in 3D is silver and white; screenshots are never tinted (the monitor in front is untouched, only neighbours dim and defocus). Reduced motion keeps the static depth (bevels, tilts) and drops every move; phones get the lighter versions.

## Layout
- ≥1200px: a sticky rail beside the stage. The document scrolls.
  - Tucked by default to a 64px channel strip: monogram, cue keys, scribble strip, fader cap.
  - The full 272–320px rail (wordmark, timecode and world clocks, pages, run of show, write tile, house lights and monitor) lives folded into the strip's right edge. Hovering the cap unfolds it from that edge (a clip growing outward, its contents sliding out a frame apart) and folds it back into the same edge.
  - Clicking the cap or pressing `\` pins it open: the panel slides the last 64px over the strip as the strip fades. Tucking reverses that.
  - Once per session, the first time the visitor scrolls past half a screen, it opens on its own, holds 1.4 s and folds back into the cap, which lights as it lands; then a caption says how to open it. Never for anyone who has opened it themselves (`rail-known`); caption only under reduced motion.
- 768–1199px: a top bar (wordmark, timecode, menu) and a bottom bar (run of show drawer, write to me).
- <768px: the same bars; the menu is a full-screen list; everything stacks.

## Surfaces
- **Stage** (`/`): the dithered projection (poster first, WebGL after idle, follow spot, scan band, warm-up), safe-area marks at 90% and 93%, the name behind his shoulder, identity line, crawl. House lights up: the colour photograph (85% saturation, edges cleaned; on stacked layouts its foot and sides fade into the page) instead of the projection. No on-air card: HumStage is mentioned sparingly (the owner, 2026-12-18). Then the reel and a contact cue.
- **Reel** (`/work`, home): 3D vertical strip of monitors for fine pointers; a horizontal snap strip on touch and phones; a list under reduced motion. Index list, description column, counter, live feed (video loop or cycling frames), background name with the width transition.
- **Views** (`/work`): a Reel / Flat / Volumetric switch (native radios, the current one inverted with an infrared tally edge; a 10px CSS-3D slab on Volumetric turns every 5s as a nudge). Flat: cards in a grid, each a scroll-snap carousel of screens with the loop first. Volumetric: thick brushed-aluminium monitor slabs in a dark studio, sides tinted from the screen's average colour, a softbox key and a cool rim, near-black haze in depth, a faint floor reflection, an index strip, a silver hover wipe; a CSS-3D staircase without WebGL or under reduced motion. One 16f dolly between views: the outgoing view exits in place, the incoming arrives from alternating lanes 1f apart, text last.
- **Board** (`/work/<slug>`): one world of every product on a torus, clusters as contact sheets (anchor at double size, desktop frames, phone strips, full-page strips, artifacts, a stencilled plate), WebGL tiles with a subtle lens bulge and a dither dissolve, a DOM layer for plates and focusable tiles, inertia, pinch and wheel zoom, flights between clusters with URL sync, minimap, project info sheet, list view.
- **Pages**: cue sheet with standby/go lights, the HarmonyKloud signal chain, end credits (Experience) · teleprompter (About) · patch bay (Toolkit) · rundown (Now) · call sheet (Contact) · dead air test pattern (404).
- **Depth**:
  - **Stage:** the projection reads depth from `cells.png`'s green channel through a parallax lookup (nose forward, silhouette edge at zero), under a critically damped camera (pointer yaw ±4°, pitch ±2°, pitching down as the stage leaves). A projector beam with dust motes falls on the follow spot. On scroll the portrait dollies back and up, and its dots lift off (a 2D canvas, `components/stage/Handoff.tsx`) and gather into the first reel monitor as it flies in from 1200px back.
  - **Reel:** a monitor wall turning with the fractional scroll position, 9px graphite bezels, depth-of-field on neighbours, a pointer sheen on the glass.
  - **Board:** zoomed out past 0.4 it tilts up to 35° like a lit table, with a light pool, contact shadows and fog; plates float above; long flights arc.
  - **Experience:** rows swing into a racked sheet; rack-unit nodes with a sagging return cable in front; credits on a backward tilt.
  - **Toolkit:** the bay tilts about the screen's centre line; bevelled jacks; lit cords hang as verlet ropes.
  - **About:** the prompter band gets a hood and a beam-splitter pane carrying the current line mirrored.
  - **Contact:** a slate whose stick snaps shut; Talkback turns like a shallow carousel.
  - **404:** a CRT.
  - **Pacing:** sets rise from depth as they arrive; the next cue is flown in with its cue number behind it; a programme timecode with chapter marks on the right edge.

## Iconography
Hand-drawn SVG in `components/ui/Icon.tsx`: 1.5px stroke, square caps, mitred joins, 16px grid. External links get ↗ and open in a new tab with `rel="noopener"`.
