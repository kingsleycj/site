# Rebuild brief: Kingsley Nweke portfolio, v2 ("Backstage")

You are rebuilding this portfolio from scratch, in this repository. The owner has given total permission to rewrite every file. What survives is the **record** (jobs, titles, dates, projects, statuses, numbers, links). The copy, the wording, the design language and the components of v1 do not survive. Nothing on the new site should read or look like the current one.

Read the whole brief before writing code. Then read, in order: `CLAUDE.md` (project rules, some of which this brief replaces; see §12), `content/` (the facts), `public/screens/board/manifest.json` (the screenshots), the stills in `reference/inspiration/`, and the two live reference sites. `DESIGN.md` and `PRODUCT.md` describe v1; use them for facts only. Older sites of his (for example kingsley-work.vercel.app) are **not** references: the owner didn't build them and doesn't like them. Don't open them.

Standard: it must compete with eugenetkv.com and viki-studio.com, not sit below them. Someone landing on it should feel curious (*who is this person, and what has he built?*) and keep going to find out. Simple is a failure here. At the same time it is built by someone who cares that it loads fast on a mid-range Android phone in Lagos and works for a client in London or Texas on the first try. Expert motion, nothing generic, nothing templated, nothing that breaks the keyboard.

---

## 1. The job in one paragraph

A dark, black-and-silver portfolio with two accent colours, built around one idea: **Kingsley works backstage**. The home page is a stage with his portrait as a projection. Experience sits permanently down the left side as a cue list. Work is presented the way eugenetkv.com presents projects: an ordered reel you move through one product at a time, with an index list. Click a product and you land on **one huge draggable board that holds every product**, centred on the one you clicked, which you can drag around, zoom out of to see everything he has built, and fly between. Every screen is full of motion graphics that feel like a broadcast control room: timecode, tally lights, wipes, cuts, a lower-third crawl, a dithered projection. It stays honest about what is live, what is on a testnet and what is unsigned.

---

## 2. What stays and what goes

### Stays (the record; facts only, re-worded freely)
- Every job, real title, organisation, place and date in `content/experience.ts`. Titles are exact: **Backend Developer** (TekAIDA Consulting, 04/2026–present), **Backend Developer** (HarmonyKloud, 06/2025–present), **Web3 Developer** (Genesys Tech Hub, 12/2024–12/2025), **Backend Engineer** (Genesys Tech Hub, 03/2022–07/2023), **Co-founder** (HumStage, 02/2026–present).
- Every project and its facts in `content/projects.ts`, plus two new ones (§9.3): **DETECK** and **Search Beam**.
- Education (B.Eng Computer Engineering, Enugu State University of Science and Technology, 2018–2023, Second Class (Upper); never a CGPA), the Nikolai Tesla Award (Web3 Student of the Year, Genesys Tech Hub, 12/2025), two certificates (Backend Developer, Web3 Developer; Genesys Tech Hub).
- Contact details, socials and the résumé PDF in `content/site.ts` and `public/resume/`.
- The portraits in `public/images/` (transparent cut-outs: `kingsley-dark.png` black and white, `kingsley-colored.png` colour).
- The only numbers allowed anywhere: 4+ years building (since 2022) · 500+ users on HarmonyKloud · 633 tests behind the HumStage server · every phone saw a vote inside 255ms when a simulated 500-person event was played against a production build · 95/100 mobile and 100/100 desktop PageSpeed on Imago Dynamics Media · 300+ SIMBI-AI questions during the Learnable demo · 50+ students on eBuzz in launch week. Keep the 255ms claim's nuance: it was a load test against a production build, not a real 500-person event.

### Goes (do not reuse, do not paraphrase closely)
Design language of v1: the profile card plus sliding stage plus floating dock; green of any shade (`#00e155` and family); the chip headline with an italic serif accent word; Inter; Instrument Serif; the glossy ribbon; the fanned stack; the rotating badge; the employer marquee; stat counters; `(01)—Label` eyebrows; pill buttons as the default button; the light-first `#f5f5f5` page; the blue-lilac stage.

Copy of v1, including these lines and anything close to them: "Hey, I'm Kingsley" · "I build backends & whole websites that hold up" · "Still mostly curious" · "Curious by default" · "Quick on unfamiliar ground" · "Allergic to hand-waving" · "Not a straight line" · "What I reach for" · "On my desk this month" · "Close to the users" · "Start with the work I'd be quizzed on" · "Four years in, and the part I still like best is the bit I haven't figured out yet" · "I'd rather ship something I can explain than something that merely works" · "Open to what's next" · "Let's talk" · "Take my résumé" · "The pitch / The proof" · "Worked at (2022–26)" · every v1 project kicker ("Five hundred phones, one room, no login", "Strangers, real money, and no reason to trust each other", "Four AI providers, one interface, zero refactors", "A whole website, from the copy to the DNS", "A study buddy that lives in Telegram and remembers you", "A central bank's rulebook, expressed in Solidity") · "If it's ambiguous, it's my fault" · "Sometimes it does, which was the interesting part". Add these to a test (§11.5) so they can't creep back.

---

## 3. Who he is, and the personality of the site

### What the evidence says
Taken from his GitHub (62 public repos, profile README), Instagram (@kingsleycj_: seven posts in ten years), HumStage's channels, the projects themselves and the portraits. Facts are facts; the reading is an interpretation the owner can correct.

- **Quiet, private, lets the work talk.** Seven Instagram posts in a decade: a few full-length shots outdoors on a sunny campus, a laptop full of code, a sharp group photo, a moody black-and-white profile in flannel, a close-up in glasses. Both portraits show him in a black shirt, glasses, straight to camera. He literally dresses like stage crew.
- **Works on the part nobody sees.** Backends, payment ledgers that can't drift, realtime fan-out, AI provider routing, smart contracts, a desktop app that sends a room's screen to a vision mixer over NDI. His startup, HumStage, *is* stage technology.
- **Precise and honest about status.** Devnet is called devnet. Unsigned installers are called unsigned. "Nothing here has ever moved real money."
- **Builds for the global stage and for home.** Two of his three current roles are remote for foreign companies: a US healthcare platform in Texas used by 500+ people, where he trains and supports national and international clients himself (HarmonyKloud), and sole backend engineer on a UK consultancy's AI product (TekAIDA Consulting, Bedford, England). DojoPay runs on Solana for anyone with a wallet; Search Beam is open source for GNOME users anywhere; HumStage translates questions into French as well as Igbo, Hausa and Yoruba. He also builds for local realities: a naira token on central-bank rules, medicine verification (DETECK), events "from Sunday service to Saturday night", Paystack. The site must say plainly that he works with international teams and clients and can take a foreign brief end to end, while Lagos stays home.
- **Fixes his own tools.** When the GNOME launcher extension he relied on stopped loading on GNOME 50, he wrote a replacement from scratch (Search Beam) and published it. Keyboard-first. Learns in public (a long tail of Solana and Solidity exercise repos).
- **Range.** Backend, web3, AI infrastructure, a desktop app, whole marketing sites, and the human side: he tests features, trains clients and sits with users on live calls at HarmonyKloud.

### The thesis: "Backstage, in black"
Backend is backstage. Stage crew wear black so the audience never sees them, and the show still runs. That is the personality:
- **Black** is the stage blacks: matte, layered, deep. Black is played with, not just used: matte (page), satin (rail), gloss (cards: a 1px top highlight and a faint specular gradient), perforated (the background grille).
- **Silver** is the hardware: flight-case aluminium, mic grilles, faders, the projector lens. Silver is light, not grey: chrome on display type, a brushed texture on the rail edge and buttons, steel for body text.
- **The accents are the invisible spectrum**, the light just outside what you can see, the way backend work sits just outside what users see:
  - **Infrared** (warm red-orange): the tally light, the red lamp that means *you are live*. Used for live things, the current item, the one action that matters on a screen.
  - **Ultraviolet** (cool violet): standby. Used for things in progress: pilot, beta, devnet, testnet, building.
  Infrared and ultraviolet contrast with each other and with the cool silver, and neither is green.
- **Broadcast control room** is the motion and interface vocabulary: timecode, tally lights, safe-area marks, cue lists, wipes, cuts, a lower-third crawl, bars and tone, a programme monitor. Use it with restraint: precise and cool, never kitsch. Hiring managers decide in five seconds, so every metaphor sits next to a plain word (§6).
- **A Lagos engineer on international time.** Broadcast control rooms have a wall of world clocks. So does this site: Lagos first, then London and Texas, the two places his current clients sit (§6.2). A visitor abroad sees their own time next to his on the contact page (§7.10).

### Curiosity is the brief
The site should make people want to find out more, and reward them when they do:
- **Withhold, then reveal.** The portrait resolves only where the follow spot points. The board shows one product, then zooms out to show everything. Cue rows open on hover. The teleprompter reveals the About text line by line.
- **Make wandering pleasant.** The board is a place you drag around because it feels good, not a gallery you click through.
- **Hide a few things for the curious:** `?` opens a keyboard map styled like a mixer's key legend; `T` plays bars and tone (sound only if the monitor is on); the minimap is draggable; hovering the timecode shows the frame count since the visitor arrived. Every hidden thing is optional and never blocks content.
- **End every page with a next cue** (where to go next), so nobody hits a dead end.

### Voice for the new copy
Stage-manager calm. Short declarative sentences, exact nouns, first person. Says what is live and what isn't. At most one dry line per page. No exclamation marks. Never: passionate, cutting-edge, ninja, rockstar, guru, synergy, leverage, innovative, seamless, robust, world-class, game-changer, "I'm a…" openers.

Sample lines to show the register; they are not final, and every one is fact-safe:
- "Software engineer in Lagos. I build the parts of a product you never see, for teams in the US, the UK and at home, and lately a company of my own: HumStage."
- "On air: HumStage. Sign-ups, live Q&A, polls and the big screen, for every kind of event."
- "Scroll to cue the next one. Enter to open."
- "Drag to look around. Esc to close."
- "Dead air. Nothing is scheduled at this address."

Write all copy into `content/` (components never hard-code words). Every claim must trace to a fact in §2, §9 or the owner's answers.

---

## 4. Reference analysis (what the owner wants borrowed)

Stills are in `reference/inspiration/`. Visit both sites yourself at 1440×900 and on a phone before building. Borrow **patterns and quality**. Never their assets, copy, names, fonts or exact compositions.

### 4.1 eugenetkv.com (Eugene Tykva): the work format to follow
What it does:
- **Preloader:** black screen, `000 / 100` counter at left, the first project name scrambling at right (letters shuffle into place), then corner brackets grow from the centre and the reel arrives.
- **The reel (index):** a vertical stack of project cards in 3D, bent like a strip around a cylinder. The active card is centred and framed by corner brackets, with four discipline tags placed at its corners. Neighbours above and below recede and curve away. The wheel moves one project at a time.
- **Behind the reel:** the project names run as a huge horizontal line of text, blurred and split with chromatic aberration, the active name sharp in the middle.
- **Index list:** bottom-left, every project with its sector in two mono columns; the active row is inverted, with a barcode-like stripe animating beside it; clicking a row moves the reel there.
- **Right column:** a two-line description and "LIVE AT domain" or "ARCHIVED AT domain". A `001 / 008` counter at left, the month and year at right. Hovering a card shows an "OPEN PROJECT" tag that follows the cursor.
- **Click a card → the board:** the card expands into a full-screen board of that project's website screens (hero crops, sections, phones) tiled edge to edge with thin black gutters. A lens bulge bends the edges. You drag with inertia ("(DRAG TO NAVIGATE)"); the cursor label reads "CLICK TO CLOSE"; corners show the project name, date, tags and a "PROJECT INFO" button. Esc closes.
- **Chrome:** name and title top-left, "AVAILABLE WORLDWIDE" plus a live clock, "LIGHTS ON / SOUND OFF" toggles (lights on = a pale grey theme), Contacts and Approach links. The Approach page scatters letters in 3D space that assemble into sentences as you scroll.
- Stack: three.js, GSAP, IBM Plex Mono plus a display grotesk.

What we take: the **format**. Products listed in an ordered reel plus an index list; one in focus at a time; a description column; click opens a full-screen draggable board of the product's real screens; corner HUD; cursor labels; Esc to close. The owner chose **"Both"** for what a click opens (§7.4): one board holding every product, landing on the one clicked.
What we don't take: the cylinder-and-brackets look as-is, the chromatic name marquee, the barcode stripe, the particle starfield, the floating-letters page, their fonts.

### 4.2 viki-studio.com (Viki Studio): the layout and detail to learn from
What it does:
- **Fixed left rail** (~295px): logo, email, nav as small grey filled boxes (Projects / About us / Contacts), a Flat mode / Volumetric mode switch, and a "Leave a request" tile with a thumbnail photo pinned bottom-left. The rail never moves; the right panel scrolls on its own, separated by hairlines.
- **Home:** a photo portrait rendered as a dithered halftone of black dots inside a wireframe perspective box, edges dissolving into soft blur; the name split huge left and right ("Viki." / "Studio"); socials stacked top-right in mono.
- **Type system:** mono uppercase labels everywhere (IBM Plex Mono), a tight grotesk for display (Inter Tight), a faint dot-matrix background pattern.
- **Projects:** filter tabs, each project a big card with its own image carousel (`1/7`, prev/next), name, category, year. Volumetric mode turns the cards into thick 3D slabs and monitors floating in space beside a thumbnail strip.
- **About:** numbered services, each with a slowly rotating wireframe cube, "Competencies" lists with dot leaders, a team photo with a caption tag, a two-column awards list with "Load more", and a location plus live clock in each panel header.
- **Contacts:** the email unscrambles character by character; a playable snake game ("Ready to play? :) Press start and go!").
- **Details:** a small black square cursor that trails the pointer with a frame-rate-independent lerp; a preloader of a square outline with a segment chasing round its edge and a percentage.

What we take: the **fixed side rail with a list on it** (ours holds the experience cue list, §6.2); the inner-panel discipline of hairlines and mono labels; a dithered treatment of the portrait; scramble text used sparingly; a lerped custom cursor; a live clock; small playful hidden interactions.
What we don't take: the wireframe box, the split name layout, grey filled nav boxes, their fonts, the snake game.

### 4.3 humstage.app today (for the HumStage cluster and facts)
Rebuilt since v1: dark, teal accents, Montserrat, big photography of Nigerian audiences laughing at their phones, a scroll-driven hero ("Run every part of your event from one place." → "The whole room, in on it."). Before / During / After tabs, "One app for every kind of event" (church services, conferences, birthday parties, weddings, classes and workshops, community meetups), polls and Quickfire quizzes, AI for the person asking (Polish, Simplify, Speak, Translate into Igbo, Hausa, Yoruba, French and more) and for the team (Group, Summary, Screening, Recap), "Plan the whole day in one message" (⌘J), an MCP server so Claude or ChatGPT can set up an event, HumStage Desktop with NDI (up to 8 outputs), sign-ups and tickets (up to 12 ticket kinds, Paystack, QR check-in), a "Join the pilot" button. The desktop download page shows **version 0.2.0 (10 Dec 2026) for Windows, Mac and Linux, installers not yet signed**. Numbers in its UI mock-ups (612 in the room, 148 questions, 9 polls) are demo data. **Never use them as traction.**

---

## 5. Design system

### 5.1 Colour (dark is the default: "house lights down")
Starting values; verify every text pair is WCAG AA in `tests/contrast.test.ts` and adjust if one fails.

| Token | Dark (default) | Light ("house lights up") | Job |
|---|---|---|---|
| `--void` | `#050506` | `#E7E8EA` | page |
| `--satin` | `#0B0B0D` | `#EEEFF1` | the rail |
| `--carbon` | `#111215` | `#F4F5F6` | raised panels, sheets |
| `--graphite` | `#1A1B1F` | `#FFFFFF` | cards, hover |
| `--seam` / `--seam-strong` | `#1F2024` / `#2B2D32` | `#D3D5D9` / `#B9BCC2` | hairlines |
| `--steel` | `#7C828B` | `#50555D` | muted text, labels |
| `--silver` | `#BFC4CC` | `#2A2D33` | body text |
| `--chrome` | `#E9EBEE` | `#0B0C0E` | headings |
| `--ir` | `#FF4A1C` | `#B02E0C` (as text) | live, tally, the one action |
| `--uv` | `#8B6BFF` | `#5A3FD6` (as text) | in progress, standby |

- **Ratio per screen:** about 80% black, 17% silver, at most 3% accent. If a screen looks colourful, it's wrong.
- **Status semantics (always with a text label, never colour alone):** Live → infrared dot with a 1Hz tally pulse · Pilot / Beta / Devnet / Testnet / Building → ultraviolet dot, steady · Shipped (finished client work) → hollow silver ring.
- **Chrome type** (display sizes, 48px and up): a vertical metal gradient with a hard horizon at the middle, for example `linear-gradient(180deg,#FFF 0%,#D9DDE2 30%,#8E949C 49%,#F4F5F7 51%,#A9AFB7 75%,#E6E8EB 100%)` clipped to the text, plus a narrow specular band that sweeps across on hover and on entering view. Solid `--chrome` under `forced-colors` and in the light theme.
- Screenshots are never tinted, filtered or recoloured. They show the real sites as they are.

### 5.2 Materials and texture
- **The grille:** the page background is perforated metal, a dot grid (about 2px holes at 8px pitch) barely visible on `--void`, lit by the cursor: within ~280px the dots brighten toward steel and grow slightly, like a follow spot passing over a speaker grille. Build it in CSS (two dotted layers; the bright one masked by a radial gradient at CSS-variable cursor coordinates updated in rAF), not WebGL. A slow ambient light sweep every ~12s when the pointer is idle. Static on touch devices and under reduced motion.
- **Brushed silver:** a very fine horizontal noise on the rail's edge, buttons and the board HUD (repeating gradient, 2–3% contrast). No full-screen grain.
- **Gloss black cards:** a 1px top inner highlight (white at 6%) and a faint diagonal specular sheen that follows the cursor across the card.

### 5.3 Typography
All three families are open-source (verify the licence file of each, then self-host woff2 in `public/fonts/` via `next/font/local`, Latin subset, preloading only the display and text faces):
- **Display: Hubot Sans** (variable weight and width; confirm the axis ranges in the font files and use the widest and narrowest it offers where this brief says 125 and 75). Uppercase, width 112–125, weight 700–850, tight tracking, in chrome. The width axis is a motion tool (§8).
- **Text: Mona Sans** (variable). Body 16–18px, weight 400/500, line-height 1.5.
- **Mono: Monaspace Neon** (or Argon if it pairs better). Labels, timecode, cues, HUD: uppercase, 11–12px, +0.04em tracking, tabular numerals.
- No serif, no italic accent word, no Inter.
- Craft: tabular numerals wherever numbers align, real apostrophes and quotes, non-breaking spaces in "255 ms", "UTC+1" and dates, hanging punctuation on big quotes, `text-wrap: balance` on headings, `pretty` on paragraphs.

### 5.4 Layout, grid, iconography
- **Desktop (≥1200px):** a fixed left rail of 300px (clamp 272–320) plus the stage. The document scrolls; the rail is sticky at `100dvh`. (Viki scrolls an inner panel; we keep native document scroll for keyboard, anchors and back-button behaviour.)
- **Tablet (768–1199px):** the rail collapses to a top bar (wordmark, timecode, tally, menu) and the cue list moves to a pull-up drawer.
- **Phone (<768px):** top bar; the menu is a full-screen overlay of large stacked items; everything stacks in one column.
- 4px base grid; hairlines rather than boxes; 0–4px radii (hardware, not bubbles); card radius 2px at most.
- Icons are hand-drawn SVG in one component: 1.5px stroke, square caps, 16 and 20px grids. External links get a ↗ glyph and open in a new tab with `rel="noopener"`.

### 5.5 Imagery
- **Portrait:** `kingsley-dark.png` is the hero, rendered as a projection (§7.2). Pre-render a static dithered poster (WebP, made with sharp in a script) so the first paint never waits for WebGL.
- **Screenshots:** from `public/screens/board/` (§10) only. The legacy flat files in `public/screens/*.webp` exist so v1 keeps working until the switch; delete them when v2 replaces v1.
- Instagram photos are not in the repo and are not to be downloaded. If the owner supplies more photos, add a contact-sheet strip on the About page.

---

## 6. Information architecture and global chrome

### 6.1 Routes
| Route | Plain name | On-page title (metaphor) |
|---|---|---|
| `/` | Home | The stage (hero) followed by the reel |
| `/work` | Work | The reel, full screen |
| `/work/[slug]` | A project | The board centred on that project, with its story (server-rendered) |
| `/experience` | Experience | Run of show |
| `/about` | About | Backstage |
| `/toolkit` | Toolkit | Tech rider |
| `/now` | Now | On deck |
| `/contact` | Contact | Call sheet |
| 404 | — | Dead air |

Nav labels are the **plain words**. The metaphor is the page's title when you arrive, with a cue number in mono (`Q3`). Each link's accessible name is the plain word.

### 6.2 The rail (desktop), top to bottom
1. **Wordmark:** "KINGSLEY NWEKE" in Hubot Sans (width 125, weight 700, ~15px, chrome); beneath it in mono, "SOFTWARE ENGINEER · LAGOS".
2. **Timecode clock and world clocks:** `LAGOS 02:14:07:19 WAT`. Hours, minutes, seconds and frames at 25 fps, ticking. Beneath it, smaller and in steel: `LDN 01:14 · TX 19:14` (Europe/London and America/Chicago via `Intl`, so daylight saving is right). Fixed width, tabular. Render placeholders on the server and start on the client (no hydration mismatch, no layout shift). Under reduced motion: `02:14 WAT`, updated each minute.
3. **Tally line:** infrared dot plus "ON AIR: HumStage" → https://humstage.app (new tab). Every HumStage mention on the site links there in a new tab.
4. **Nav:** the routes above as a mono list. The current page gets an infrared tally bar at the left edge; the others are steel and brighten on hover.
5. **Run of show** (the experience list, always visible on desktop): one row per role, newest first, numbered as cues by start date (Q1 Genesys Tech Hub, Backend Engineer, 03/2022 · Q2 Genesys Tech Hub, Web3 Developer · Q3 HarmonyKloud · Q4 HumStage · Q5 TekAIDA Consulting, 04/2026). Each row shows the cue, the org, the exact title and the period; current roles carry an infrared dot. Hover or focus a row and it expands to a one-line note plus a thin bar showing that role's span on a 2022→now scale. Click → `/experience#<id>`.
6. **Bottom tile:** a small dithered portrait thumbnail, "WRITE TO ME" with an arrow glyph → `/contact`. Under it, two toggles in mono: `HOUSE LIGHTS: DOWN/UP` (theme; dark default, choice remembered, no-flash inline script) and `MONITOR: MUTED/ON` (optional UI sounds, §8.6; off by default).

### 6.3 Other global pieces
- **Cursor** (fine pointers only): a 10px silver ring, the follow spot, trailing with a frame-rate-independent lerp (`1 - 0.9^(dt·60)`). Over links it fills infrared at 20% and grows ×1.6. Over draggable areas a label pill reads `DRAG`; over reel cards `OPEN ⏎`; on the board `CLOSE ✕`; over external links `NEW TAB ↗`. The native cursor stays on inputs and selectable text. Under reduced motion the cursor snaps (no lerp).
- **Lower-third crawl** (home, and the foot of `/work`): a broadcast news ticker of honest statuses, for example `HUMSTAGE ● LIVE · PILOT — DESKTOP 0.2.0, UNSIGNED · DETECK ● LIVE · DOJOPAY ● DEVNET · VIBECRAFT ● LIVE · gNGN ● TESTNET · SEARCH BEAM ● SHIPPED …` (final labels per §9). It pauses on hover and focus and has a visible pause button (WCAG 2.2.2). Static under reduced motion.
- **Route transition (the cut):** a one-frame infrared hairline across the stage, a hard cut to the new page, then the new content settles in (§8).
- **Preloader ("bars and tone"),** first visit per session only, 1.4s at most: seven monochrome bars from chrome to void plus one infrared and one ultraviolet bar, "PROGRAM START" with timecode counting real load progress, then the bars collapse to a single line and cut to the stage. `aria-hidden`; the server-rendered page is underneath the whole time. Skipped under reduced motion.

---

## 7. Page by page

### 7.1 Shared rules
Every page: server-rendered text (crawlable, readable without JavaScript); motion layered on top; a designed state for hover, focus, active, loading and empty; nothing outside the viewport at 390, 768, 1024, 1440 or 1920px.

### 7.2 Home: the stage
- **The projection:** the black-and-white portrait as a WebGL ordered-dither image (Bayer 8×8) in silver dots on void. A soft **follow spot** tracks the cursor: inside it the dither resolves toward the continuous-tone photo, with a smooth falloff. With no input, the spot drifts on a slow Lissajous path. A faint scan band rolls down every few seconds, like a projector. On load the image warms up like a projector lamp: dots appear through a threshold ramp over 24 frames. The poster WebP is the LCP image; the shader swaps in after idle on capable devices.
- **Framing:** broadcast safe-area marks around the portrait (title-safe 90%, action-safe 93%) as thin lines with 9px mono labels. This is our frame device, not brackets and not a wireframe box.
- **Name:** "KINGSLEY" and "NWEKE" in chrome Hubot Sans at display size, placed so the portrait overlaps them (a letter or two behind his shoulders). The width axis breathes with scroll velocity and pointer speed, clamped and smoothed.
- **Identity line:** in Mona Sans, from `content/` (sample in §3).
- **Tally card:** bottom-left of the stage: `● ON AIR`, "HumStage", one line on what it is, `humstage.app ↗`.
- **Crawl** along the bottom edge.
- **Below the fold:** the reel (§7.3) as the next section of home, so a visitor who scrolls meets the work at once; then a short contact cue.

### 7.3 Work: the reel (the eugenetkv format, our look)
- **Order:** HumStage first, then the products with real website screens, then those without, then the early work. Proposed order (confirm with the owner): HumStage, DETECK, DojoPay, VibeCraft, Imago Dynamics Media, HarmonyKloud website, SIMBI-AI Bot, gNGN Token, Search Beam, and an "Early reel" card holding CivicLink, Tutera, eBuzz and Medbloc.
- **The reel:** a vertical sequence of product "monitors" (16:10 cards showing `desktop-00`). The active one is centred at full size; neighbours above and below recede in 3D along a gentle curve. Use CSS 3D transforms on real `<a>` elements; reach for WebGL only if CSS can't hold 60fps. The active card has a **tally border** in its status colour, safe-area marks, a source label top-left (`SRC 01: HUMSTAGE`) and timecode top-right. It plays like a live feed: its video loop if it has one (§10.2), otherwise cycling through that product's `pick` frames every ~1.6s with a dither dissolve.
- **Behind the reel:** the active product's name, huge, in chrome Hubot Sans. On change, the outgoing name squeezes to width 75 and fades while the incoming one expands from 75 to 125 (the width-axis transition, not a chromatic marquee).
- **Index list** (bottom-left of the stage): `01  HUMSTAGE  EVENTS  ● LIVE`, one row per product, number, name, sector, status. The active row is inverted (chrome background, void text) with an infrared tally bar at its edge. Click a row and the reel travels there.
- **Description column** (right): two or three lines, role, year, status label, and `ON AIR AT humstage.app ↗` for live products or `SOURCE ↗` / `ON TELEGRAM ↗` / `ON EXTENSIONS.GNOME.ORG ↗` as fits.
- **Controls:** the wheel or trackpad moves one product per gesture (with a threshold and a cooldown); vertical drag and swipe; ↑/↓; number keys 1–9; Enter, click or tap opens the board. A counter `03 / 10` and the hint "Scroll to cue the next one. Enter to open." Scrolling past the last product releases the page and continues down; never trap the scroll.

### 7.4 The board ("Both": one board of everything)
- **One world, one cluster per product.** A cluster is a contact-sheet composition of that product's real material from the manifest: the anchor tile (the product's first `pick`, usually `home-desktop-00`, double size), the desktop frames in reading order, the mobile frames as a strip of tall tiles, full pages as long vertical strips, artifacts as framed cards, and a cluster plate (name, status, year, role, set like a stencil on a flight case). Clusters sit on a grid in reel order with generous gutters. The world wraps around (a torus), so panning never hits an edge.
- **Entering (the take):** from the reel, the active card travels and grows into its anchor tile's position (FLIP, 16 frames, dolly easing) while the camera is already centred on that cluster. Every other tile arrives through a dither dissolve, rippling outward from the anchor by distance.
- **Moving:** drag with inertia (exponential decay, clamped velocity); wheel or trackpad pans; pinch or ⌘/Ctrl+wheel zooms (0.25–1.5); keys: arrows pan, `+`/`−` zoom, `0` fits everything, `[` and `]` previous and next cluster, `I` project info, Esc closes, Tab moves through the current cluster's tiles with a visible focus ring. Double-click a tile to zoom to it at 1:1.
- **Zoomed out** (≤0.4): low-res tiles, cluster plates scale up to stay legible, and the whole body of work is visible at once. Click a cluster and the camera flies there (24–32 frames, ease-in-out), updating the URL to `/work/<slug>` with `history.pushState` (no remount).
- **HUD (our corners):** top-left `PROGRAM: HUMSTAGE` plus the status; top-right timecode and zoom %; bottom-left the stack as a mono line (`TYPESCRIPT / FASTIFY / SOCKET.IO / …`); bottom-centre "Drag to look around. Esc to close."; bottom-right `PROJECT INFO` and a minimap of every cluster with a viewport rectangle.
- **Project info:** a sheet slides in from the right (40% width; full-screen on phones) with the case story (§7.5). The board dims and stops moving underneath.
- **Renderer:** preferred is WebGL2 for the tiles (instanced textured quads, the dither dissolve in a shader, a subtle edge bulge that eases off during fast drags), with a DOM layer above for labels, plates and focusable elements. Fallback, and the reduced-motion version, is a DOM board: the same clusters as a native-scrolling grid with no zoom. If WebGL2 is unavailable, use the DOM board.
- **Performance:** virtualise (only tiles in the viewport plus a margin get textures or DOM); pick a texture width for the zoom (generate 600, 1200 and 1800 variants); decode with `createImageBitmap`; cap texture memory; stop the render loop when idle, when the board is closed and when the tab is hidden.
- **Accessibility:** the board is a dialog with a focus trap and Esc; a visually hidden list mirrors every tile (alt text, link to the live page); cluster changes are announced politely; a "List view" toggle swaps to the DOM grid for anyone who prefers to scroll.
- **Phone:** full-screen overlay, one-finger pan, pinch zoom, tap a tile to focus it, project info as a bottom sheet, and the List view toggle.

### 7.5 The case story (the body of `/work/[slug]`)
Server-rendered so it's crawlable and readable without the board: name, status label with its note, period, role, links, then four short parts in new words: **the problem**, **the hard part**, **what I built**, **where it stands**. Then the stack and the "early reel" or related projects. HumStage's story must reflect today's product (§9.2). With Cache Components, read `params` inside a Suspense boundary (see `CLAUDE.md`).

### 7.6 Experience: run of show
- **Cue sheet:** a table with CUE | TIME | ROLE | WHERE | NOTES. Each role is a row; as a row enters view its cue light goes ultraviolet (STANDBY), then infrared (GO) with a one-frame flash, then settles. Expanding a row reveals the details, newly written from the facts.
- **The HarmonyKloud way of working as a signal chain:** BUILD → TEST → TEACH → LISTEN, with a return feed from LISTEN back to BUILD. A signal pulse travels the chain continuously (compositor-only, WAAPI on transforms). Each node opens its explanation. Facts: APIs for patient data and appointments, integrations with Waystar and Office Ally, reliability, deployment, notifications and error handling; he tests every feature before release and suggests better ideas; role-based training, onboarding, go-live readiness and follow-up sessions; works directly with national and international clients and troubleshoots live on calls; 500+ users. Never name a client or a person; never mention audit logging or Electronic Visit Verification.
- **Credits:** education, the award and certificates as end credits, scroll-linked (not auto-playing), readable as a plain list under reduced motion.

### 7.7 About: backstage
- **Teleprompter:** the About text (4–6 short paragraphs of new copy) scrolls through a fixed reading band at ~40% of viewport height. The line in the band is full-opacity chrome, the rest steel at about 35%, and a thin infrared rule marks the band. Use CSS scroll-driven animations with a JS fallback; under reduced motion it's a plain column.
- **Facts block:** based in Lagos (WAT, UTC+1); building since 2022; studied computer engineering in Enugu; building HumStage.
- **How I work:** a short list written like a stage manager's notes, drawn from the evidence in §3 (keyboard-first, writes the docs others build against, tests before calling it done, says the honest status). New words only.

### 7.8 Toolkit: tech rider
A **patch bay**. Each tool is a labelled jack, grouped by the problem it solves (the groups in `content/toolkit.ts`; rename freely). Outputs down the right are the projects and roles. Patch cords (SVG curves with a little sag) connect every tool to the projects whose stack lists it. Hover or focus a tool and its cords glow infrared; hover a project and its tools light up. Tools that belong to a way of working (client training, live troubleshooting) patch to the HarmonyKloud role. Derive the cords from `content/` through canonical tool ids (normalise "PostgreSQL" vs "PostgreSQL on Supabase"). Keyboard-operable, with a text equivalent ("Used in: HumStage, DojoPay").

### 7.9 Now: on deck
A rundown of three or four current items with a month label, each linked to its project, with a `NEXT` cue on the first. The items in `content/now.ts` are from October 2026 and partly out of date; ask the owner for this month's items (§13). Until then, show the October items labelled October.

### 7.10 Contact: call sheet
Laid out as a call sheet: CALL TIME (his live local time, and the visitor's own time from `Intl` with the difference, for example "Your time 09:14 · Lagos 15:14 · 6 hours ahead"), LOCATION (Lagos, Nigeria · WAT, UTC+1 · works remotely with teams abroad), then email (unscrambles on view, one click to copy with a `COPIED` confirmation), WhatsApp, phone (only if the owner confirms it stays public), GitHub, LinkedIn, X, Instagram, and the résumé PDF. One large `WRITE TO ME` action (mailto). The availability line comes from the owner.

### 7.11 404: dead air
A monochrome test pattern with one infrared and one ultraviolet bar, frozen timecode, "Dead air." and one line, with links back to the stage and the work.

### 7.12 Metadata
Title and description rewritten in the new voice; JSON-LD Person (name, jobTitle "Software Engineer", worksFor HumStage, sameAs socials); sitemap and robots; the OG image is the chrome name on void with the dithered portrait and `ON AIR: HumStage`. Make the OG route static if possible (inline the fonts). A new favicon (a tally dot in a silver ring).

---

## 8. Motion system

### 8.1 Principles
Broadcast precision. Moves are cuts, wipes and camera dollies, not floaty fades. No bounce or overshoot (critically damped springs only). Every effect has a job: orient, confirm, reveal, or show something is live. Animate transform and opacity (plus clip-path, mask and shaders where smooth). 60fps on an M1 laptop and at least 50fps on a mid-range Android; if an effect can't hold that, simplify it.

### 8.2 Time is counted in frames (25 fps, 1f = 40ms)
4f micro (160ms) · 8f UI (320ms) · 12f panels (480ms) · 16f page and take (640ms) · 24f camera moves (960ms) · 36f maximum, preloader only (1440ms). Stagger in whole frames (1–2f per item). Put these constants in `lib/motion.ts`.

### 8.3 Easing
`dolly` `cubic-bezier(.65,0,.35,1)` for camera and page moves · `settle` `cubic-bezier(.16,1,.3,1)` for arrivals · `cut` = `steps(1)` for hard cuts.

### 8.4 Signature moves
1. **Cut:** a one-frame infrared hairline, a hard cut, then content settles (8f, 8px rise, 1f stagger per line).
2. **Wipe:** a vision-mixer wipe (`clip-path: inset()` with a 1px chrome edge line) between home sections and behind reel changes.
3. **Take:** reel card to board anchor (FLIP, 16f, dolly).
4. **Dither dissolve:** images and the portrait arrive through an ordered-dither threshold ramp (shader on WebGL surfaces, opacity elsewhere).
5. **Specular sweep:** a band of light crosses chrome type on hover and on entering view (16f).
6. **Width breath:** display type moves along the width axis with scroll velocity, plus the 75→125 name transition in the reel.
7. **Ticks:** timecode, counters and cue numbers tick. Character scramble is allowed only for the email reveal and the board HUD's name change, 8f at most.
8. **Tally pulse:** live dots pulse 100→60% opacity at 1Hz.

### 8.5 Reduced motion (`prefers-reduced-motion: reduce`)
No preloader; the poster image instead of the shader; the reel becomes a static list of cards; the board opens as the DOM grid; the crawl stops; no cursor lerp; no width breath; the teleprompter becomes a column; tally dots steady; cuts become instant swaps. Don't branch server-rendered markup on this; decide on the client after mount, or use CSS media queries.

### 8.6 Sound (optional, off by default)
If you build it: tiny WebAudio-synthesised sounds (no audio files): a soft tick on cue changes, a low click on the take, and nothing that loops. Never autoplay; the `MONITOR` toggle turns it on, and the choice is remembered.

---

## 9. Content

### 9.1 How to write it
New words for everything, in the voice of §3, into a rewritten `content/` with types in `content/types.ts`. Keep the project story structure (problem → hard part → what I built → where it stands). Honest status on every project, with a note. HumStage leads. Every HumStage mention links to https://humstage.app in a new tab. Never mention a former name of HumStage. HarmonyKloud: no client names, no individuals, no real app screens, no audit logging or EVV, and the website claim stays "I revamped the HarmonyKloud website" with a link to https://harmonykloud.com and no stack listed.

### 9.2 HumStage has changed since v1's copy (re-read humstage.app before writing)
- The desktop app is no longer "Windows and Linux, macOS coming": it is **version 0.2.0 (10 Dec 2026) for Windows, Mac and Linux, installers not yet signed**. Don't call it "out of beta" or "beta" without checking the site; the homepage and download page didn't use the word on 2026-12-18.
- The site's main button is **"Join the pilot"**. A proposed status is "Live · Pilot", with the note covering the unsigned desktop installers. Confirm with the owner.
- New, real features worth a line: AI for the person asking (polish, simplify, speak, translate into Igbo, Hausa, Yoruba, French and more) and for the team (group, summary, screening, recap); drafting a whole event from a programme; an MCP server for Claude or ChatGPT; up to 8 outputs from the desktop app; up to 12 ticket kinds; livestream overlays; "show on phones too".
- Facts that still stand: anonymous questions store no name; the Fastify and Socket.IO server over PostgreSQL and Redis; R2; Paystack; Docker on Render; the Electron desktop app with HDMI and NDI; 633 tests (ask whether it has grown); the 255ms load test.
- HumStage's Instagram mentions running a live quiz at a conference. Don't use it unless the owner confirms it.

### 9.3 New projects (the owner approved both)
**DETECK**: https://deteck.ng · source https://github.com/kingsleycj/deteck
- Medicine verification for Nigeria. Anyone can check a pack's serial number against the records its manufacturer shared, see the pack's recorded journey and recall status, and, in the beta, compare photos of the pack with the manufacturer's packaging. Manufacturers, pharmacies and distributors keep the records; the DETECK team reviews and corrects them. Free to check, no account needed. Wording in five languages.
- Stack: SvelteKit (Svelte 5, adapter-node), TypeScript run directly by Node 24, Postgres 18 with Drizzle, Better Auth (organisations, TOTP), pg-boss for background jobs, Cloudflare R2, Resend, Claude for the packaging check, Vitest and Playwright with axe checks, pnpm workspaces (web app, worker, core).
- Status: live; the packaging check is in beta; "report a suspected fake" is switched off for now. Repo created 10/2026. The footer reads "Building DETECK with partners across Nigeria's medicine supply chain."
- **Unknown, ask the owner:** his role (founder? sole engineer?), the period, and whether to name partners (don't).

**Search Beam**: https://extensions.gnome.org/extension/11602/search-beam/ · source https://github.com/kingsleycj/search-beam
- A Spotlight-style search popup for GNOME Shell 50: one shortcut opens GNOME's own search (apps, settings, files, every search provider) in a centred box. Keyboard-first (Enter opens the top result, arrows and Tab move, Esc returns to the window you were in); closes when you open a result, click outside or switch window; configurable colours, transparency, radius, border, font sizes and blurred-wallpaper background; multi-monitor.
- Why it exists: the extension it replaces (Search Light) stopped loading on GNOME 50, so he wrote a replacement from scratch for the current GNOME Shell APIs. Published on extensions.gnome.org for GNOME 50. Repo created 11/2026, JavaScript.
- Status: "Shipped · on extensions.gnome.org". Don't quote install counts.

### 9.4 Fix while you're there
- The DojoPay source link (https://github.com/kingsleycj/dojopay) returns 404 (private or renamed). Drop it or use the URL the owner gives.

---

## 10. Visuals: screenshots, video and the tools on this machine

Visuals carry this site. Every cluster on the board and every card in the reel should look like a wall of real, striking material: photography, bold layouts, products in use. A text-heavy frame is filler; never lead with one.

### 10.1 Screenshots (captured 2026-12-18)
- `public/screens/board/<slug>/` holds 307 WebP files across 9 products, and `public/screens/board/manifest.json` describes each one: product, page, source URL, device, colour scheme (only VibeCraft and Imago have two), kind, width, height, and `pick: true` on the **60 visually strongest frames**.
  - Kinds: `frame` is one viewport per scroll step (index 00 is the first screen); `full` is the whole page; `artifact` is a real public page for a project without a site of its own.
  - Lead every cluster and the reel's live feed with the `pick` frames.
- **Every page of every site was crawled, and the visual ones were captured:**
  - HumStage: home, features, how-to, download, docs, contact, FAQ, and the "From Claude or ChatGPT" docs page.
  - Imago Dynamics Media, now 118 files: home (dark and light), work, about, the team page (strong portraits), philosophy, services, creative production, the insights journal, four photo-led articles, and the FastCash case study.
  - DETECK: home, check (with its mascot), for business, scan, developers.
  - VibeCraft (dark and light); DojoPay.
  - HarmonyKloud: home plus the first screens of overview, about, pricing, help centre, security, HIPAA, client portal and FAQ.
  - gNGN Token (repo page), SIMBI-AI Bot (Telegram and repo pages), Search Beam (extensions.gnome.org, repo, and the repo's own results image).
- **Left out on purpose:** HarmonyKloud pages with product UI or client names (billing, scheduling, authorization, documentation, receivables, clinicals, reporting, telehealth, partners) and its named testimonial; Imago's footer-only frames; HumStage's home full page (scroll-driven, so it renders empty).
- **Sizes:** desktop frames 1600×1000 (captured at 2×); mobile frames 780×1688; full pages 1200 wide.
- **Alt text isn't written.** Look at each image and write a specific alt into `content/` (what the page says and shows). Never claim more than the image shows.
- Generate the smaller variants the board needs (600 and 1200 wide) at build time or with a script; don't hand-resize.
- To recapture or capture new pages, see `docs/capture/README.md` (`crawl.mjs` finds and scores every page of a site; `capture.mjs` captures; `build-screens.mjs` converts and writes the manifest).
- The legacy flat files in `public/screens/*.webp` were refreshed so v1 stays accurate until launch. Delete them when v2 replaces v1.

### 10.2 Video loops (build these in P4)
Still screenshots of a moving product undersell it. Give every product with a live site a short silent loop, used as the reel's live feed and as a moving tile in its cluster:
- **Scroll-throughs, automatic:** record each public site with Playwright's `recordVideo` (1440×900, smooth scripted scroll and a hover or two, 8–12s), then encode with ffmpeg to H.264 MP4 and VP9 or AV1 WebM, 25 fps, no audio, about 1.5 MB or less each, with a poster frame from the first `pick`.
- **Product in use, from the owner:** HumStage running a room, VibeCraft building something, DojoPay's ledger reconciling, DETECK checking a pack. The owner records these with Screen Studio (installed) and they get trimmed and graded in DaVinci Resolve (installed). List the clips you want in `SUGGESTIONS.md` with the exact moment to capture; don't block on them.
- **Rules:** `muted playsinline loop`, play only while visible (IntersectionObserver), pause when the tab is hidden, never under reduced motion (show the poster instead), lazy-load everything below the fold, `preload="none"` until near the viewport.

### 10.3 The toolchain available on this machine
- **Cavalry 2.8.2, connected to Claude Code through its MCP server** (`mcp__cavalry__*`: scripts, layer snapshots, docs). Use it for:
  - animatics of the signature motion before coding (the preloader, the take, the cue light, the signal chain, the crawl), set at 25 fps so durations translate straight into `lib/motion.ts`;
  - rendered assets: the OG image and a short social teaser video, the test-card and bars art, a chrome matcap or gradient texture for the chrome type and WebGL surfaces;
  - layer snapshots, to review motion with the owner frame by frame.
  Runtime motion stays in CSS, Motion and WebGL. Don't ship Lottie or a Cavalry player (that would add a dependency).
- **DaVinci Resolve 21, Screen Studio, CapCut:** product-in-use clips and a launch showreel of the finished site.
- **Affinity 3 and Sketch:** the wordmark, favicon and any vector art, exported as clean SVG. Icons stay hand-drawn in `components/ui/Icon.tsx`.
- **ffmpeg, cwebp and sharp (in a scratch folder):** encoding video and images.
- **Blender** is not installed. Not needed for the plan above. If a real 3D asset earns its place (for example a chrome monogram rendered as an image sequence or a matcap), ask the owner to install it and connect the Blender MCP server.
- **For QA, an MCP server for Chrome DevTools** (performance traces, LCP and CLS, layout shifts, animation frames) would help; ask the owner before adding any MCP server.

---

## 11. Technical architecture

### 11.1 Stack and dependencies
- Next.js 16 App Router (already installed; the Next in `node_modules` is newer than your training data, so read `node_modules/next/dist/docs/` before using an API you're unsure of), TypeScript, Tailwind 4, Vercel.
- Runtime dependencies stay **`next`, `react`, `react-dom`, `motion`**. WebGL is hand-written WebGL2 in a small internal helper (`lib/gl/`: context, program, texture loader, instanced quad, one shared rAF loop). If that becomes unworkable, `ogl` is the only permitted addition; record why in `SUGGESTIONS.md`. No three.js, GSAP, Lenis, icon packs or component kits.
- Keep the URL as the source of truth (`/work/<slug>` is the board's location; `?view=list` the List view).

### 11.2 Suggested structure (start clean; delete v1 components and routes)
```
app/            routes from §6.1, layout, not-found, opengraph-image, sitemap, robots
content/        types.ts, site.ts, projects.ts, experience.ts, toolkit.ts, now.ts, contact.ts, screens.ts (manifest → typed entries + alt)
lib/            fonts.ts, theme.ts (house lights + no-flash script), motion.ts (frames, easings), timecode.ts,
                cursor.ts, gl/*, board/* (camera, inertia, layout, virtualisation), contrast.ts, cn.ts
components/
  chrome/       Rail, Wordmark, Timecode, Tally, Nav, CueList, WriteTile, HouseLights, Monitor, Cursor, Grille, Crawl, Preloader, Cut
  stage/        Projection (shader + poster), Name, IdentityLine, TallyCard
  reel/         Reel, ReelCard, ProductIndex, ReelCaption
  board/        Board, BoardGL, BoardDOM, Cluster, Plate, Hud, Minimap, InfoSheet
  pages/        CueSheet, SignalChain, Credits, Teleprompter, PatchBay, OnDeck, CallSheet, DeadAir
  ui/           Icon (hand-drawn), StatusDot, Label, Button, ExternalLink
scripts/        poster.mjs (dithered portrait poster), screens-variants.mjs
```

### 11.3 Performance budgets
- LCP < 2.0s on simulated 4G for `/` and `/work/<slug>`. The LCP element is the name text or the poster image, never a canvas.
- Initial JS for `/` ≤ 120KB gzipped; WebGL, the board and the patch bay are code-split and load after idle or on intent.
- CLS 0. No font swap jank (size-adjusted fallbacks). DPR capped at 2 (1.5 on phones) for canvases.
- Lighthouse targets: desktop performance ≥ 95, mobile ≥ 85; accessibility, best practices and SEO 100.

### 11.4 Accessibility
WCAG 2.2 AA. Semantic landmarks (the rail is a `nav` plus an `aside`). Visible focus everywhere (a 2px chrome ring with a 2px offset). Everything keyboard-operable, including the reel, board, patch bay and teleprompter. Motion can be paused. Colour is never the only signal. Alt text on every image. Pass the axe checks on every route.

### 11.5 Tests (`npm run check` must pass)
- `content.test.ts`: real titles exact; HumStage first and linked; HarmonyKloud rules; banned buzzwords; the v1 lines listed in §2 banned; every project has a status kind from the allowed set (add `pilot` if the owner agrees), a note and a link; numbers only from the allowed list.
- `screens.test.ts`: every screen referenced in `content/` exists on disk with matching dimensions and a non-empty alt; no HarmonyKloud file outside the manifest; every manifest file is used or deliberately listed as unused.
- `contrast.test.ts`: the new tokens, both themes, AA.
- `toolkit.test.ts`: every project stack item maps to a canonical tool id.
- `routes.test.ts`: the nav registry matches the routes.

### 11.6 QA before calling any phase done
Playwright lives outside the repo (see `docs/capture/README.md` for the setup that matches this machine's Chromium). Screenshot every route at 390, 768, 1024, 1440 and 1920 wide; probe every route for elements outside the viewport (a `truncate` inside a grid or flex item needs `min-w-0`); walk the keyboard through the rail, reel and board; repeat with reduced motion and with WebGL disabled; run Lighthouse on `/` and one `/work/<slug>`.

---

## 12. Project rules: what holds and what changes

**Still holds:** the owner commits (never run `git add`, `commit`, `push`, `merge`, `tag` or branch deletion unless told to in that message; propose a conventional message with no attribution trailers); never invent facts, metrics, logos, testimonials, clients or traction; real job titles; HumStage linking and no former name; HarmonyKloud rules; honest status; all copy in `content/`; Motion uses `m.*` under `LazyMotion` if you keep that setup; every effect has a reduced-motion fallback; Playwright never becomes a dependency; keep scope to this brief and put disagreements in `SUGGESTIONS.md`.

**Changes (the owner has asked for a complete overhaul):** the palette (black, silver, infrared, ultraviolet replaces neutral-plus-green); type (Hubot Sans, Mona Sans, Monaspace replace Inter and Instrument Serif); the layout references (`reference/inspiration/` replaces `reference/refrerence-1.png` and `reference-2.jpeg`; move those two into `reference/v1/`); the shell (rail plus stage plus board replaces card plus sliding stage plus dock); "no gradients except the ribbon" (chrome gradients are now part of the system).

At the end, rewrite `CLAUDE.md`, `DESIGN.md`, `PRODUCT.md`, `README.md` and `SUGGESTIONS.md` to describe v2.

---

## 13. Ask the owner first (once, in one batch, at the start)

1. DETECK: your role, the period, and where it sits in the order (proposed: second, after HumStage).
2. HumStage status label: "Live · Pilot"? Is 633 still the test count? Any other number you're happy to publish?
3. Search Beam as "Shipped · on extensions.gnome.org": correct?
4. DojoPay source link: now private? Remove it or give the new URL.
5. This month's "On deck" items.
6. The availability line, and whether the phone number stays public.
7. The thesis ("Backstage, in black", infrared and ultraviolet): keep or redirect?
8. UI sounds, opt-in: build them or skip?
9. Any more photos for the About page?
10. Is the domain still kingsleynweke.vercel.app?
11. Foreign clients: which markets to speak to first (US, UK, Europe, elsewhere), which kinds of work to offer (full-time remote, contract, project builds), and is there a booking link (Cal.com, Calendly) for the call sheet?
12. US or UK spelling across the site?
13. Your résumé lists a Community Development Service President Recognition (NYSC, Bauchi State). Add it to the credits?
14. LinkedIn hides itself from logged-out visitors, so its headline, About text and cover image weren't read. If any of it should shape the site, export the profile as PDF (or screenshot the cover) into `reference/`.
15. Product-in-use clips (§10.2): will you record them, and which moments matter most?

Don't block on these: build with the proposals above and mark anything unconfirmed in `SUGGESTIONS.md`.

---

## 14. Phases (stop at the end of each, summarise, wait for the owner)

| Phase | Scope | Done when |
|---|---|---|
| P0 Read and plan | This brief, `CLAUDE.md`, `content/`, the manifest, the reference stills, both live sites; ask §13 | A short written plan; questions asked |
| P1 Foundation | Tokens, fonts, house lights (no-flash), `lib/motion.ts`, `lib/gl` skeleton, the new content model with all facts and new copy, tests from §11.5; delete v1 components and routes | `npm run check` passes; a bare page renders with the new type and colour |
| P2 Chrome | Rail (wordmark, timecode, tally, nav, run of show, write tile, toggles), cursor, grille, crawl, preloader, the cut transition, responsive top bar and menu | Every route has the chrome; keyboard and reduced motion verified |
| P3 The stage | Projection shader and poster, name, identity line, tally card, home below the fold | LCP and CLS budgets met on `/` |
| P4 Work | Reel, index, caption; the board (WebGL plus DOM fallback, clusters from the manifest, take, zoom, minimap, info sheet, URL sync); `/work/<slug>` server-rendered story; alt text for every screen | Every product's cluster is browsable by mouse, touch and keyboard; Esc returns to the reel on the same product |
| P5 Pages | Experience (cue sheet, signal chain, credits), About (teleprompter), Toolkit (patch bay), Now, Contact, 404, OG image and metadata | All routes complete at all widths |
| P6 Polish and QA | Motion tuning, performance, accessibility, cross-device probes (§11.6), docs rewritten (§12) | Lighthouse targets met; the owner's review |

The test for the whole thing: a hiring manager knows in five seconds that he's a software engineer building HumStage, and keeps exploring because the site is a pleasure to move through.
