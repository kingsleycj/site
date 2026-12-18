# SUGGESTIONS.md

What's unconfirmed, where I departed from the brief and why, and what's left for you. Nothing here blocks the site.

## Waiting on your answers (the §13 questions) — what the site does until then

1. **DETECK**: no role line and no period, because neither is in the record. It sits second in the reel. Its story's "What I built" assumes the repository under your account is your work. Confirm your role and dates (`content/projects.ts`).
2. **HumStage status**: "Live · Pilot", with a note on the unsigned installers. 633 tests is still the published figure. Tell me if it has grown or if you want another number published.
3. **Search Beam**: "Shipped · on extensions.gnome.org".
4. **DojoPay**: retired from the site at your request (its interface is out of date). Its captures, video and copy are gone; it's still in git history on `main` if it ever comes back.
5. **On deck**: the October items, labelled October, rewritten. The HumStage one notes that 0.2.0 has since shipped. Send this month's items for `content/now.ts`.
6. **Availability and phone**: there's no availability line, only a plain "Based in Lagos. Working remotely with teams in the US and the UK." The phone number is hidden (`site.contact.phone.public` is `false`); WhatsApp stays.
7. **Thesis**: kept ("Backstage, in black", infrared and ultraviolet).
8. **Sounds**: built, opt-in, synthesised (a tick on cue changes, a click on the take, a 1 kHz tone on `T`). The monitor toggle in the rail turns them on.
9. **Photos for About**: none added. A contact-sheet strip is easy to add if you send some.
10. **Domain**: still `https://kingsleynweke.vercel.app` (`content/site.ts`).
11. **Foreign clients**: the copy says US, UK and Nigeria and offers to take a brief end to end. There's no booking link. Tell me which markets and kinds of work to lead with, and send a Cal.com or Calendly link if you have one.
12. **Spelling**: UK throughout.
13. **NYSC CDS President Recognition**: not in the credits yet.
14. **LinkedIn**: not read (it hides from logged-out visitors).
15. **Product-in-use clips**: see "Clips to record" below.

## Talkback (the "Write to me" intake) needs one setting to send directly

Every "Write to me" now opens `/contact/brief`: topic, details, the brief (files up to 4 MB in total, or a link), who they are, then a review. To have briefs arrive in your inbox with attachments, add `RESEND_API_KEY` in Vercel's environment variables (see `.env.example`). Until then the last step hands the finished brief to the visitor's own mail app, and attachments have to be added there by hand. Nothing is stored, and there's spam protection: a hidden field, a minimum fill time and a per-instance rate limit. Tell me if you'd rather use a different provider.

## Changes on 2026-12-18 (second round)

- SIMBI-AI Bot, gNGN Token and Search Beam moved out of the reel and the board into "Public access", the open-source section on `/work`. Their old `/work/<slug>` URLs redirect to their entries there.
- On phones and portrait tablets the home page shows the portrait first, then the name, the intro and the on-air card.
- The grille's light is quieter and dims to almost nothing over text, links and fields, so reading never fights the dot pattern.

## Third round (2026-12-18)

- **The rail tucks into a channel strip by default** on desktop. Monogram, cue keys that still navigate, your name on a vertical scribble strip, and a fader cap: hover it and the full rail slides out beside the strip; click it or press `\` to pin it. A first visit gets one slow peek and a caption. To make pinned the default, change the head script in `lib/theme.ts` (`data-rail`).
- **Nothing appears twice on one screen.** On the home page "On air: HumStage" lives only in the stage's card (the rail line, top-bar chip and strip light step aside), the ticker left the hero, the reel's link says "humstage.app", and reel cards lost their second clock. On Experience the rail's run of show steps aside for the cue sheet. The frame labels ("Title safe", "Action safe") are gone; the thin frame lines stay.
- **The last E tucks under the photo.** `components/stage/NameFit.tsx` measures the shoulder's edge from the portrait's silhouette and slides NWEKE so only the E's bottom corner goes behind it, at any width and in either rail state.
- **The reel scrolls natively.** The old wheel handling could take a trackpad's momentum as a second step and let go after the second project. Now the stage pins inside a section with one 70dvh stretch of scroll per product, so it can't skip, trap or release before the last product.
- **Prompts for the next big pieces** are in `docs/prompts/`: `3d-scroll-experience.md` (depth and scroll pacing across the site), `portrait-colour-reveal.md` (black and white to colour and back) and `work-view-modes.md` (flat and volumetric views of the work, after Viki Studio's projects page).

## Three views of the work (2026-12-18)

`/work` has a switch in its head: **Reel** (as before), **Flat** and **Volumetric**. The choice is remembered and shows in the URL (`/work?view=flat`, `/work?view=volumetric`). The home page keeps the reel and links to the other two. Built from `docs/prompts/work-view-modes.md`.

- **Flat** is a grid of cards, two columns from 900px. Each card is a swipeable carousel of the product's screens, its loop first, with prev/next and a counter. Clicking a screen opens the board.
- **Volumetric** is hand-written WebGL2 (`lib/gl/volume.ts`, 8.6 KB gzipped, loaded only when chosen). Every product is a thick monitor slab in a dark studio, alternating either side of a centre line, with about four in the clear and the next ones coming out of the haze. The page scrolls natively and the camera follows. The strip on the right is the index. Keys: ↑/↓, 1–9, Tab through the strip, Enter to open.
- **Fallbacks.** Reduced motion, no WebGL2, fewer than four cores or the data-saver setting get a static CSS-3D staircase with the same strip. Under forced colours Volumetric is hidden and shows the cards.
- **Measured** on the production build (M1 Pro, 1440×900):
  - 60 fps while scrolling the set, with no long tasks.
  - `/work` first-load JS +2.6 KB gzipped.
  - Lighthouse on `/work`: 87 mobile, 100 desktop; Volumetric 97 on desktop.
  - Accessibility, best practices and SEO 100; CLS 0.

What I cut or read differently:

- **No filters.** With seven projects, Products / Client sites / Early work would leave one to four per view, and the brief marked them optional. They're easy to add later with a `group` on each project.
- **"Forced colours: Flat only"** I read as: Volumetric is hidden and `?view=volumetric` shows the cards. The reel stays, since it's plain DOM.
- **A click on any visible slab opens it**, not only the one in front. A click on a strip thumbnail flies there first; a second click (or Enter) opens.
- **Names behind a nearer slab are hidden**, so a label never floats over another product's screen.
- **At most two loops play in the set** at once (one on phones), and only in the clear.
- **No worker or OffscreenCanvas.** Measured first: frames stay under 16.7 ms on the main thread, so a worker would add moving parts without a gain.
- **Flat opened from a cold link on a phone** scores 82–84 in Lighthouse (LCP about 5 s). The view is chosen after hydration so the page stays prerendered, and its screens can't start before then. The default `/work` scores 87. A faster cold Flat would need the server to render it, which means a dynamic route.

Also: `motion` is still in `package.json` dependencies from v1, though nothing imports it. Remove it when convenient; the rule is `next`, `react` and `react-dom` only.

## Where I departed from the brief

- **Phone reel goes sideways.** On touch screens and below 768px the reel is a horizontal snap strip (eugenetkv does the same on phones). A vertical swipe reel either traps the page or misfires. Fine pointers keep the vertical 3D reel.
- **Board cursor says DRAG, not CLOSE.** A click on the board doesn't close it, because double-click zooms a tile to 1:1, taps on phones focus a tile, and a stray click shouldn't throw you out. Close is the ✕ in the corner and Esc.
- **JS budget.** 120 KB gzipped for `/` can't be met on Next 16: React DOM, React and the Next router alone are about 155 KB gzipped. This site's own code on `/` is about 35 KB. The WebGL projection and the board renderer load after idle or on intent. Reaching 120 KB would mean leaving Next.
- **Zoom range.** The board's zoom runs from "fit everything" (about 13% at 1440×900) to 240%, not the 25–150% in the brief. With every product on the board, 25% doesn't show the whole body of work, and 1:1 on a desktop frame needs about 200%.
- **Clusters are curated**: at most 32 tiles each, picks first. The rest are listed with a reason in `content/screens.ts` (`unused`), as the screens test expects.
- **No 1800-wide variants**: desktop originals are 1600 wide, so the original is the top tier.
- **Cavalry animatics skipped.** You asked me to keep building without review stops, so the motion went straight into code at the brief's frame counts. Cavalry is still the right tool for a launch teaser or a frame-by-frame review.
- **Light theme projection is a negative.** With the house lights up, the dithered portrait inverts: dark dots on light grey. It reads as a projection in a lit room. A separate light-mode poster is possible if you'd rather it didn't.
- **Search Beam's extensions-page capture is off the board.** It shows the headless browser's "no running copy of GNOME" banner and an install count, which the brief says not to quote. Its results image and repo page carry the cluster.
- **Early reel has no stack.** The record doesn't say what CivicLink, eBuzz or Medbloc were built with, so none is claimed.

## Clips to record (Screen Studio, then trimmed and graded in Resolve)

The reel already plays automatic scroll-through loops for HumStage, DETECK, VibeCraft and Imago (`public/video/`). Product-in-use clips would be stronger. Each one: 8–12 seconds, 1440×900, silent, no personal data on screen.

1. **HumStage running a room**: a phone joins with a code, asks a question, others upvote it, and it rises on the big screen. Then the host shows it on screen.
2. **HumStage Desktop**: the app sending the big screen and a lower third to a mixer as NDI sources.
3. **VibeCraft building something**: type "a one-page site for a bakery in Lagos" and let the build stream in.
4. **DETECK checking a pack**: enter a serial, see the record, the journey and the recall status.

Drop them into `public/video/<slug>.mp4` and `.webm` (960×600, 25 fps, under 1.5 MB each) and they replace the scroll-throughs.

## MktPulz, added 2026-12-18: three things to confirm

- **Who it's for.** The role line says "Sole engineer", because you're the only author in its history. Its records mention an owner and counsel. If it's client work (through TekAIDA or otherwise) or your own company, say which and I'll write the role the way VibeCraft's is written.
- **Showing it before launch.** It isn't deployed, so it has no link. Its status reads "Building · Not launched". The content test now lets a building project go without a link only when its note says it isn't deployed. The screens and the loop come from a local build with its sample content loaded, and every note and calendar entry in them is marked as a sample. A few frames show the Premium price. If that price isn't final, I'll swap those frames out.
- **When it goes live:**
  - add a `live` link in `content/projects.ts`;
  - recapture from the live site.

  Its manifest entries carry an empty `url` for now, and the board's hidden "live site" link is skipped for frames without one.
- SupaHeroz and Hotshots are paused, as you asked.

## Adding a project later

You said more projects are on the way. For each one: add it to `content/projects.ts` (the reel order is the array order), capture its site with `docs/capture/` and add its files to the manifest, write alt text and a cluster in `content/screens.ts`, and optionally record a loop into `public/video/` and `content/videos.ts`. `npm run check` will catch a missing alt, a stack item without a tool id, or a cluster file that doesn't exist.

## Ideas left out on purpose

- **Moving tiles on the board.** The board shows stills. Video textures in WebGL are doable, but they cost memory on phones for little gain next to the reel's loops.
- **A contact-sheet strip of photos on About**, if you send photos.

## Housekeeping done along the way

- Unknown `/work/<slug>` URLs return a real 404. Under Cache Components, `notFound()` inside the Suspense boundary still answered 200, so a rewrite in `next.config.ts` sends any slug outside the list to a missing path.
- Next.js went from 16.4.2 to 16.5.3. 16.4.x has seven moderate advisories, mostly cache leaks and poisoning under Cache Components, which this site uses.
- `next dev` added an "upgrade reminders" block to `AGENTS.md` telling agents to follow the CLI's instructions. I removed it and set `experimental.agentUpgrade: false`.

## Colour reveal (2026-12-18)

The portrait now turns from the projection into the colour photograph and back, as `docs/prompts/portrait-colour-reveal.md` asked: 60f up, 7 s held, 72f back, 12 s at rest. Hover or focus on the portrait or the name brings it up at once, and the Colour control holds it. Keyframe sheets for both house-lights themes, the phone fallback, the registration and reduced motion are in `/tmp/pw/colour/review/` (outside the repo, like the other Playwright output). Have a look before you call it done. Where I departed from the prompt, and why:

- **The grade has a shoulder.** `colour.webp` follows the projection's tone curve (the black-and-white cut-out's luma is the colour photo's luma to the power 1.16), but with a soft shoulder above 0.72 instead of the hard clip, so the forehead keeps its texture in colour. Its edge pixels take their colour from just inside the silhouette, because the cut-out still carried the brown backdrop and it graded into a pale outline. The curve is written down in `scripts/poster.mjs`.
- **With the house lights up, the negative turns positive during the melt, not the bloom.** Flipping it with the bloom left a full continuous negative on screen halfway (black face, white hair), which read as an X-ray. Now the dots take the photograph's tone as they grow, like a print coming up through the screen, and the bloom is only ever a change of saturation, in both themes.
- **The follow spot shows a positive preview with about 60% of the colour.** In the dark theme it's a glimpse. In the light theme it opens a darker window into the negative, which is honest to the photo but heavier. Say if you'd rather it stayed a negative there.
- **The bloom front travels over the skin only.** The shirt is nearly black and showed nothing of its colour arriving, so a front that crossed it spent half the reveal on nothing. The registration (red and blue separations landing on press) is timed to the visible bloom, not to the first quarter of its clock, which ran before any colour showed.
- **The name keeps the projection.** On phones and portrait tablets the name sits over the shirt. In colour the shirt is black, and with the lights up the name vanished into it. Below the name the portrait now stays a projection.
- **The state machine lives in `lib/reveal.ts`, not the component**, so it loads with the projection after idle. Initial JS for `/` grew by 434 bytes gzipped.
- **Focus means the Colour control.** The portrait and the name aren't focusable, and making them tab stops would add two stops that do nothing. With motion on, the control stays hidden until a keyboard reaches it: focus brings the colour up, pressing holds it. Under reduced motion it's always visible and it's the only switch.
- **The phone fallback uses the halftone screen of `.halftone-in`** (the same 8px screen growing to 6px dots), but not the class itself, because a one-shot 12f animation can't run backwards when someone turns it around halfway.
- **Reduced data (Save-Data) downloads nothing until someone asks** (hover, focus or the control), and there's no automatic cycle.
- **Forced colours show the poster only.** The WebGL projection doesn't start there either.
- **Measured headless, not on devices.** At 1440×900 (2×, Metal), the reveal and return held 60 fps: 16.8 ms worst frame, no long tasks, no layout or shift from the cycle, and the poster is still the LCP. The phone fallback under 4× CPU throttling averaged 57 fps (p95 16.8 ms), with three one-frame hitches from 200–280 ms GPU tasks when the masked layer first rasterises (software GL in emulation). Check both on a real M1 and a mid-range Android before you rely on the numbers.
- **Already on the home page before this change:** the rail's timecode lays out about 19 times a second, and the page load has a CLS of 0.008, both identical without the reveal. Worth a look on their own.
