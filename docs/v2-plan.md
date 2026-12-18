# v2 "Backstage": working plan

Brief: `docs/rebuild-prompt.md`. This file holds what P0 found, the calls I'm making where the brief leaves room, and the phase status. Unconfirmed answers also go in `SUGGESTIONS.md` once P1 rewrites it.

## Status
- [x] P0 Read and plan (2026-12-18). The owner said to build straight through and commit only at big milestones; the §13 questions are unanswered, so the defaults in `SUGGESTIONS.md` apply.
- [x] P1 Foundation: tokens, fonts, house lights, motion constants, the content model and new copy, alt text for all 307 screens, tests; v1 removed.
- [x] P2 Chrome: rail, top bar, drawer, cursor, grille, crawl, preloader, the cut, key legend, sounds.
- [x] P3 The stage: dithered poster, WebGL projection, name, identity line, tally card.
- [x] P4 Work: reel (3D, strip, list), board (WebGL plus list view, take, zoom, minimap, info sheet, URL sync), case stories, video loops.
- [x] P5 Pages: experience, about, toolkit, now, contact, 404, OG image, sitemap, robots, icons.
- [x] P6 Polish and QA: probes at five widths, keyboard walk, Lighthouse, docs rewritten. Results in the final summary.

## What P0 checked
- Read the brief, `CLAUDE.md`, all of `content/`, `PRODUCT.md`, `SUGGESTIONS.md`, `docs/capture/README.md`, the manifest and the reference stills.
- Live, 2026-12-18: eugenetkv.com and viki-studio.com on a phone (the stills only cover desktop); humstage.app (home, features, download) and deteck.ng, re-read for wording.
- Confirmed on humstage.app: desktop 0.2.0, 10 Dec 2026, Windows, Mac and Linux, installers not signed (Windows SmartScreen and macOS Gatekeeper steps spelled out); up to 8 outputs; "Join the pilot"; MCP server for Claude and ChatGPT; up to 12 ticket kinds; translation into Igbo, Hausa, Yoruba and French. Neither the home page nor the download page says "beta". v1's "Desktop app in beta" label and "Windows and Linux, macOS coming" line are now wrong.
- Confirmed on deteck.ng: the five languages are English, Pidgin, Hausa, Yorùbá and Igbo. The footer says checks depend on manufacturers recording their products, and that DETECK "can't test what is inside a pack". That line goes into its status note.

## The material on hand

| Product | Files | Picks | Notes |
|---|---|---|---|
| Imago Dynamics Media | 118 | 17 | dark and light; strongest photography (team, articles) |
| HumStage | 89 | 15 | 8 pages; one look |
| VibeCraft | 32 | 7 | home only, dark and light |
| DETECK | 25 | 6 | 5 pages |
| HarmonyKloud website | 20 | 7 | public pages only, already filtered |
| DojoPay | 17 | 4 | home only |
| Search Beam | 3 | 2 | artifacts; `results.webp` is the popup itself |
| SIMBI-AI Bot | 2 | 1 | artifacts (Telegram, repo) |
| gNGN Token | 1 | 1 | artifact (repo page, text-heavy) |
| Early reel (4 projects) | 0 | 0 | no images |

## Calls I'm making (flag any you disagree with)
1. **Phone reel goes sideways.** On a phone eugenetkv turns its reel horizontal (swipe left and right, index list below) so it never fights page scroll. The brief asks for vertical drag and swipe everywhere. A vertical swipe reel on a phone either traps the page or misfires. Below 768px the reel will be a horizontal swipe strip; tablet and desktop keep the vertical 3D reel.
2. **Clusters are curated, not dumped.** If every file went on the board, Imago's cluster would be six times the size of most and HumStage's 89 tiles would bury the anchor. Each cluster gets its picks first, then frames in reading order, a mobile strip and at most two full pages, capped at about 32 tiles. The rest are listed as deliberately unused in `content/screens.ts`, as the screens test expects. I'll do the curating during the alt-text pass, since I have to look at every image to write its alt anyway.
3. **No text-heavy leads.** gNGN and the early reel have no visual material. Their reel cards and cluster anchors become typeset plates built only from facts (status, what it is, the stack, contract address for gNGN), with the repo page as a secondary framed tile. Search Beam leads with `results.webp`, SIMBI with the Telegram page.
4. **Texture tiers: 600, 1200 and the original.** §7.4 asks for 1800-wide variants, but the desktop frames are 1600 wide. An 1800 variant would be an upscale, so the original is the top tier.
5. **`/path` redirects to `/experience`**, so links to v1 keep working. `/work/<slug>` slugs stay the same; DETECK becomes `deteck` and Search Beam becomes `search-beam`, matching the board folders.
6. **The JS budget is the tightest constraint, so I'll measure it first.** 120 KB gzipped for `/` leaves little room once Next 16 and React 19 have loaded. In P1 I'll build a bare page and report the baseline before committing to it. The plan: server components everywhere, small client islands for the clock, cursor and grille, CSS and WAAPI for chrome motion (Motion only where it earns its weight), and WebGL, the reel, the board and the patch bay behind dynamic imports.
7. **Fonts** come from GitHub's own repos (Mona Sans, Hubot Sans, Monaspace; all SIL OFL 1.1). I'll check the licence files and the real axis ranges in P1 before writing any width values.
8. **Cavalry animatics** for the preloader and the take, at 25 fps, made in P2 and P4 just before each move is coded. That way you can review them frame by frame and the durations carry straight into `lib/motion.ts`.
9. **Alt text for 307 images** in P4, product by product. I may split the looking across parallel helpers, one per product, then edit every alt myself for consistency and to make sure nothing claims more than the image shows.

## Housekeeping before P1
- `node_modules` isn't installed. P1 starts with `npm ci`, then reads `node_modules/next/dist/docs/` (Cache Components, `next/font/local`, metadata and OG routes).
- This machine runs Node 22.23.5, not 24 as `CLAUDE.md` says. Type stripping works on it, so the tests still run.
- The working tree holds an uncommitted v1 refresh (37 screenshot files plus alt text in `content/projects.ts`) and untracked v2 material (`docs/`, `public/screens/board/`, `reference/inspiration/`). P1 deletes v1, so committing the refresh first gives v1 a restore point. Doing v2 on its own branch would keep main deployable as v1 until launch.

## Phase notes beyond the brief's table
- **P1:** also move `reference/refrerence-1.png` and `reference-2.jpeg` into `reference/v1/`, and add the `/path` redirect.
- **P2:** add the tablet cue-list drawer and the phone menu. Use Viki's phone pattern (bottom bar with the main action plus MENU) as the model for the WRITE TO ME tile.
- **P4:** record the video loops with Playwright in `/tmp/pw` (outside the repo) and encode them with ffmpeg. Write the list of product-in-use clips for you into `SUGGESTIONS.md`.
- **P6:** probe every route at 390, 768, 1024, 1440 and 1920 wide, walk the keyboard through every surface, test with reduced motion and with WebGL off, and run Lighthouse on `/` and `/work/humstage`.
