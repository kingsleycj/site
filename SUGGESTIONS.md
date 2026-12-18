# SUGGESTIONS.md

What's unconfirmed, where I departed from the brief and why, and what's left for you. Nothing here blocks the site.

## Answered on 2026-12-18, and what's still open

Answered and applied:
- **DETECK:** you're its CTO and product engineer and built it on your own; the role line says so, with a period of 10/2026 to the present (taken from the repository's first commit; correct it if it started earlier).
- **HumStage:** "Live · Pilot". No test counts on the site; the load test stays once, in plain words.
- **Search Beam:** shipped, on extensions.gnome.org. **DojoPay:** retired. **NYSC recognition:** not mentioned.
- **MktPulz:** "I built the whole application". The story lists what members and staff get, in plain words.
- **Copy for everyone:** stories, the run of show and Now say what was built and what it does; tool names stay in each project's Stack list and on the Toolkit page.

Still open, none of it blocking:
1. **This month's Now list.** The page still shows October's, labelled as October. Send a few lines whenever you like.
2. **Photos for About.** Three to six pictures for a contact-sheet strip: you at work (at a desk or with a laptop), running an event with HumStage on the big screen, training or presenting, and one of Lagos or your workspace. Natural light, landscape or portrait, at least 1600 px on the long side. Leave out other people's faces unless they've agreed.
3. **A booking link** (Cal.com or Calendly), if you want one next to "Write to me".
4. **The MktPulz Premium price** shows in three of its screens. Say if it isn't final and I'll swap them out.
5. **Your résumé PDF** still lists DojoPay, shows your CGPA (the site never does), says "cutting-edge", and leaves out DETECK, MktPulz and your front-end work on VibeCraft.
6. **A domain.** The auto-reply needs one (see the Talkback section below). Tell me where the site ends up and I'll switch `site.url`.

## Talkback (the "Write to me" intake): connect Resend to switch on its emails

Every "Write to me" opens `/contact/brief`: topic, details, the brief (files up to 4 MB in total, or a link), who they are, then a review. Once Resend is connected, two emails go out, both in the site's black and silver and built to hold up in every mail client:
- **The brief, for you:** topic, details, the message, any link, the files attached, who sent it, and buttons to reply or WhatsApp them.
- **An auto-reply, for the visitor:** "It's in", the topic they picked and when it reached you, and a link to the work. It never repeats what they typed.

**Step by step:** `docs/resend-setup.md`, covering the domain, DNS, the Vercel integration, the settings, a test run, and an optional `hello@` address that works from Gmail. Briefs can reach you with just `RESEND_API_KEY`. The auto-reply needs a domain you own, verified in Resend: `vercel.app` can't be verified.

Until it's connected, the last step hands the finished brief to the visitor's own mail app. Nothing is stored. Spam protection is a hidden field, a minimum fill time, 5 sends per 10 minutes per visitor and one auto-reply per address per half hour.

## Changes on 2026-12-18 (second round)

- SIMBI-AI Bot, gNGN Token and Search Beam moved out of the reel and the board into "Public access", the open-source section on `/work`. Their old `/work/<slug>` URLs redirect to their entries there.
- On phones and portrait tablets the home page shows the portrait first, then the name, the intro and the on-air card.
- The grille's light is quieter and dims to almost nothing over text, links and fields, so reading never fights the dot pattern.

## Third round (2026-12-18)

- **The rail tucks into a channel strip by default** on desktop. Monogram, cue keys that still navigate, your name on a vertical scribble strip, and a fader cap: hover it and the full rail unfolds out of the strip's edge and folds back into it; click it or press `\` to pin it. The first time someone scrolls past half a screen in a session, it opens on its own for a moment, folds back into the cap, and a caption says how to open it (never again once they've opened it themselves). To make pinned the default, change the head script in `lib/theme.ts` (`data-rail`).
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


## Where I departed from the brief

- **Phone reel goes sideways.** On touch screens and below 768px the reel is a horizontal snap strip (eugenetkv does the same on phones). A vertical swipe reel either traps the page or misfires. Fine pointers keep the vertical 3D reel.
- **Board cursor says DRAG, not CLOSE.** A click on the board doesn't close it, because double-click zooms a tile to 1:1, taps on phones focus a tile, and a stray click shouldn't throw you out. Close is the ✕ in the corner and Esc.
- **JS budget.** 120 KB gzipped for `/` can't be met on Next 16: React DOM, React and the Next router alone are about 155 KB gzipped. This site's own code on `/` is about 35 KB. The WebGL projection and the board renderer load after idle or on intent. Reaching 120 KB would mean leaving Next.
- **Zoom range.** The board's zoom runs from "fit everything" (about 13% at 1440×900) to 240%, not the 25–150% in the brief. With every product on the board, 25% doesn't show the whole body of work, and 1:1 on a desktop frame needs about 200%.
- **Clusters are curated**: at most 32 tiles each, picks first. The rest are listed with a reason in `content/screens.ts` (`unused`), as the screens test expects.
- **No 1800-wide variants**: desktop originals are 1600 wide, so the original is the top tier.
- **Cavalry animatics skipped.** You asked me to keep building without review stops, so the motion went straight into code at the brief's frame counts. Cavalry is still the right tool for a launch teaser or a frame-by-frame review.
- **Light theme shows the colour photograph** (changed 2026-12-18 at your request; the inverted projection read as a photographic negative). Saturation is at 85%, the cut-out's edge pixels take the colour of the solid ones beside them so no light rim shows, and on phones and portrait tablets the shirt fades into the page so the name stays readable over it. It's only downloaded once the house lights go up, and the WebGL projection pauses while they are. `npm run poster` rebuilds it (`scripts/portrait-light.mjs`).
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

## Colour reveal: taken out (2026-12-18)

Built in 3900f3e and reverted at your request: the colour was too saturated and the cut-out's edge didn't sit well against the page. The portrait is the black-and-white projection again. The prompt is still in `docs/prompts/portrait-colour-reveal.md`, and the work is in git history if you ever want another go.

## Depth: the 3D scroll experience (2026-12-18)

Built from `docs/prompts/3d-scroll-experience.md`. It was behind a `?depth=1` flag for review, and at your request it's now the default and the flag is gone. Captures of every surface at 1440×900 and 390×844 are in `/tmp/pw/depth/review/` on this machine.

**What each surface does now**
1. **Stage:**
   - The portrait is a shallow volume. Its dots sit at different depths, read from a depth map baked into `cells.png`'s green channel, and the camera turns with the pointer (±4° yaw, ±2° pitch), springing without overshoot.
   - A faint projector beam with drifting dust falls on the follow spot. Dark theme only.
   - At rest it is exactly the poster, so the poster is still the LCP image.
2. **Hand-off:** as you scroll, the portrait dollies back and up, its dots lift off and loosen, and they gather into the first reel monitor as the monitors fly in from depth. Everything follows the scroll position, so scrolling up plays it backwards. On phones it's the dolly only.
3. **Reel:**
   - The monitor wall turns with your scroll continuously.
   - Each monitor has a 9px bezel, neighbours dim and blur, and a sheen follows the pointer across the glass.
   - The monitor in front is never tinted.
4. **Board:**
   - Zoomed out past about 40%, it tilts up to 35° like a lit table of contact sheets, with a light pool, soft contact shadows and fog on the far rows.
   - Plates float above their clusters, and flights between clusters rise and settle.
5. **Experience:** rows swing into a rack as they arrive, the signal chain's nodes are rack units with a sagging return cable hanging in front, and the credits roll on a backward tilt.
6. **Toolkit:** the patch panel tilts 9°, jacks have bevelled sockets, and lit cords hang as real ropes that swing and settle.
7. **About:** the prompter's reading band has a hood and a glass pane carrying the current line, mirrored.
8. **Contact:**
   - "Write to me" is a slate whose clapper snaps shut when pressed, with a clap if the monitor sound is on.
   - Talkback turns like a carousel between steps.
9. **404:** a CRT with curved glass, scanlines and a power-on with phosphor afterglow.
- **Pacing:**
  - Sections wait lower and further back at the foot of the screen and rise into place.
  - The next page's title is flown in from above, with its cue number in depth behind it.
  - A programme timecode with chapter marks runs down the right edge on desktops.


**Where I went another way, and why**
- **The stage isn't literal point geometry.** Each pixel looks the portrait up through a depth displacement in the existing shader. That reads the same at ±4°, keeps one draw call, and keeps the swap from the poster exact.
- **The hand-off dots are a separate 2D canvas.** The rule is one WebGL context per page, and moving the projection's canvas out of the hero would have meant rewriting its hover and resize logic.
- **The reel, the hand-off and the stage's scroll pitch are driven by a passive scroll listener plus one animation frame, not CSS scroll timelines.** They need the same geometry in JavaScript as the CSS. The rack, the cable, the credits, the arriving sections, the next cue and the patch panel's pivot are pure CSS scroll-driven animations.
- **The Toolkit's output column no longer sticks.** The cords are measured in the panel's own untilted space, which a sticky column would break.
- **Talkback shows only the next step's card.** The previous one sat over the step list on the left.

**Deferred**
- **The reel's floor reflection.** The reel is a vertical strip, so the monitor below the one in front sits where a floor would be. A reflection there reads as a ghost on the next screen. The Volumetric view has a floor.
- **True barrel distortion on the 404.** A CSS mask, a bowed picture and a glass vignette give the curve. Real distortion needs an SVG displacement filter or a WebGL pass, which is too much for a 404.
- **A screenshot behind the next cue.** It shows the next page's cue number in depth. A first screenshot per page would need a picture for every page.

**Measured** before the flag came off (production build, M1 Pro, the same build with and without depth, median of 3):

| | `/` mobile | `/` desktop | `/work/humstage` mobile | `/work/humstage` desktop |
|---|---|---|---|---|
| Performance, without → with depth | 87 → 87 | 99 → 99 | 89 → 89 | 99 → 99 |
| LCP, without → with depth | 4.0 s → 4.0 s | 0.75 s → 0.75 s | 3.7 s → 3.7 s | 0.79 s → 0.79 s |
| Accessibility, best practices, SEO | 100 | 100 | 100 | 100 |
| CLS | 0 | 0.008 | 0.001 | 0.011 |

- **Scrolling the home page** for 10 s at 4× CPU throttle: no task over 50 ms, with or without depth. Layouts forced from script: 156 with depth, 158 without. My pieces read scroll position in their listeners and only write in their frames.
- **The overflow probe** is clean at 390, 768, 1024, 1440 and 1920 on every route, apart from the off-screen honeypot field, cursor and tucked rail it already reported.
- `npm run check` passes.

**Things I found that were there before, for you to decide**
- **Mobile LCP is about 4 s** on simulated 4G for `/` (3.7 s for `/work/humstage`), against the brief's 2.0 s, with or without depth. Desktop is about 0.75 s.
- **Desktop CLS is 0.008–0.011**, not 0.
- **About's teleprompter fails Lighthouse's contrast check:** the waiting lines are steel at 40%, 1.76:1. It's a deliberate reading effect, but it costs that page its 100.
- **The remaining forced layouts** are the first scroll read each frame. Layout is dirty by then because the rail's clocks rewrite their text every frame and the reel re-renders when the product changes. Fixes: a shared scroll clock, or clocks that only write when a digit changes.
- **Commit 94bc4de (MktPulz) doesn't build on its own.** It picked up my board changes while they were still uncommitted; 072efad completes them. The branch tip is fine. Squash the two if you ever bisect through there.
