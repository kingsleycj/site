# CLAUDE.md — project conventions

Portfolio for Kingsley Nweke (software engineer, co-founder of HumStage). v2, "Backstage": black and silver, infrared and ultraviolet accents, a broadcast control room's vocabulary. Next.js 16 App Router, TypeScript, Tailwind 4, hand-written WebGL2, Vercel.
Read `DESIGN.md` for the design system and `PRODUCT.md` for product truth before changing UI. `docs/rebuild-prompt.md` is the brief v2 was built from; `SUGGESTIONS.md` lists what's unconfirmed.

## Commands
- `npm run dev` (also generates screen variants) · `npm run build` · `npm start`
- `npm run check` = `tsc --noEmit` + `eslint .` + `node --test tests/**/*.test.ts` (no test framework; Node strips types)
- `npm run screens` regenerates `public/screens/board/*/w600|w1200/` (git-ignored, runs before dev and build). `npm run poster` rebuilds the dithered portrait, its shader textures and the OG portrait from `public/images/kingsley-dark.png`.
- Ports 3000 and 3100 on this machine belong to HumStage's dev servers. Run this site with `npx next dev -p 3200`.
- If CSS edits don't show up, restart the dev server (Turbopack's Tailwind loader sometimes serves a stale sheet).
- Playwright for screenshots, probes and video loops lives outside the repo (`/tmp/pw`, see `docs/capture/README.md`), never as a dependency. Playwright 1.63 matches this machine's cached Chromium.

## Structure
- `content/` — every word and number, typed by `content/types.ts`. Projects with `section: "open-source"` stay out of the reel and the board (`reelProjects`, `openSource`, `projectHref` in `content/projects.ts`). `brief.ts` holds the intake's copy; `lib/brief.ts` its limits and validation, shared by the form and the route. Components never hard-code copy. `screens.ts` holds every capture with its alt text, the curated board clusters and the deliberately unused files; `videos.ts` the scroll-through loops.
- `lib/` — `fonts.ts` (the only place fonts are declared), `theme.ts` (house lights, monitor, the head script), `motion.ts` (frames at 25 fps, easings), `timecode.ts`, `media.ts` (server-only shaping of screens for the reel and board; never import it from a client component), `frame.ts` (client-safe), `tools.ts` (canonical tool ids and patch cords), `bayer.ts`, `views.ts` (the three views of `/work`: `?view=` parsing, flat slides, slab poses; pure, so the tests load it), `gl/` (WebGL2 helper, projection, board renderer, the volumetric set), `board/` (world layout, the take).
- `components/chrome` the rail, top bar, cursor, grille, crawl, preloader, key legend · `components/stage` the home hero · `components/reel` · `components/work` (`WorkViews` holds `/work`: the view switch, Flat, Volumetric, all but the switch loaded on demand) · `components/board` · `components/pages` page sections · `components/ui` primitives (`Icon` is hand-drawn).
- `app/` — `/`, `/work` (reel, flat or volumetric via `?view=`, read after mount; plus the open-source section), `/work/[slug]` (reel projects only), `/experience`, `/about`, `/toolkit`, `/now`, `/contact`, `/contact/brief` (Talkback, the intake behind every "Write to me"), `api/brief` (sends a brief through Resend when `RESEND_API_KEY` is set), `not-found`, `opengraph-image`, `sitemap`, `robots`, `icon.svg`. `/path` redirects to `/experience`; open-source slugs redirect to `/work#<slug>`. Styles: `app/globals.css` (tokens, chrome, stage) plus `app/styles/{reel,views,board,pages,brief,depth}.css`. `depth.css` holds the 3D layer across every surface (see DESIGN.md, Depth).
- `public/screens/board/` captures + `manifest.json` · `public/video/` loops · `public/images/projection/` generated portrait assets · `public/fonts/` subset woff2 + OFL licences · `assets/og/` static font instances for the share image.
- `tests/` — content rules, screens and videos, contrast, toolkit ids, routes.

## Rules (do not relax)
- Positioning: Kingsley builds whole products end to end (interface, servers, payments, AI, release). Never frame him as backend-only or as building "the parts you never see"; the sample line in `docs/rebuild-prompt.md` §3 is retired. VibeCraft: he built its backend and now owns the front end's look; "sole backend engineer" isn't the headline.
- Real job titles stay: Backend Developer (TekAIDA Consulting), Backend Developer (HarmonyKloud), Web3 Developer and Backend Engineer (Genesys Tech Hub), Co-founder (HumStage).
- Never invent facts, metrics, logos, testimonials, clients or traction. Traction numbers only from the record (the content test enforces it). The 255 ms figure always comes with "load test" or "simulated".
- Never mention a former name of HumStage. Every HumStage mention links to https://humstage.app in a new tab. Keep mentions minimal (the owner, 2026-12-18): the intro, About, the reel, its project page and its run-of-show entry; no on-air chrome, no HumStage topic in the brief form, not in the page title or share image.
- HarmonyKloud: no client names or individuals, no real app screens, no audit logging or EVV, website claim stays "I revamped the HarmonyKloud website", no stack listed, no video loop.
- Honest status on every project. Status is always a dot plus a word; colour is never the only signal.
- v1 copy and design language stay gone (`tests/content.test.ts` bans the lines). Voice: first person, stage-manager calm, UK spelling, no exclamation marks, no buzzwords.
- Write for people who aren't engineers too: plain words first, tool names in Stack lists and the Toolkit only, no test counts. Display text stays uppercase (the display font is subset to capitals, digits and punctuation).
- Type: Hubot Sans (display, uppercase, width is a motion tool), Mona Sans (text), Monaspace Neon (labels). No serif, no Inter. The fonts lack ↗ ✕ ● in display/text: use them in mono labels or `Icon`.
- Colour: about 80% black, 17% silver, at most 3% accent. Infrared = live and the one action; ultraviolet = in progress. Screenshots are never tinted.
- Runtime dependencies stay `next`, `react`, `react-dom`. No three.js, GSAP, Lenis, icon packs or component kits; `ogl` is the only permitted addition if hand-written WebGL becomes unworkable.
- Every effect has a reduced-motion fallback, decided by CSS media queries or after mount, never by branching server markup.
- Containers that hold focusable elements and clip content use `overflow: clip`, not `hidden` (focus would scroll a hidden container out of step with the WebGL canvas).
- Before calling a layout change done, probe every route (including `/work/<slug>` and 404) at 390, 768, 1024, 1440 and 1920 for elements outside the viewport.

## Git
The owner commits, or tells Claude to. Never push, merge or tag without asking. Conventional messages like `feat(board): …`, no attribution trailers. `SUGGESTIONS.md`, `CLAUDE.md`, `DESIGN.md` are normal working-tree files. `next dev` may re-add a block to `AGENTS.md`; `experimental.agentUpgrade` is off.

## Working style
- Keep scope tight; record disagreements in `SUGGESTIONS.md` instead of deviating.
- The Next.js in `node_modules` is newer than training data: read `node_modules/next/dist/docs/` before using an API you're unsure of. Known: with Cache Components, `/work/[slug]` reads params inside Suspense with `generateStaticParams`; native `history.pushState` integrates with the router (the board uses it to change projects without a remount).
