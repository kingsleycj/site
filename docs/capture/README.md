# Re-capturing the project screenshots

These scripts made everything in `public/screens/` on 2026-12-18. DojoPay was retired from the site the same day and is no longer captured. Playwright stays outside the repo (project rule), so run them from a scratch folder.

```bash
mkdir -p /tmp/pw && cd /tmp/pw
npm init -y >/dev/null
npm install playwright-core@1.63 sharp@0.35   # 1.63 matches the cached Chromium build on this machine
cp <repo>/docs/capture/*.mjs .

# Desktop at 2x and mobile at 2x go to separate folders, as build-screens.mjs expects:
DESK_DSF=2 KINDS=desktop node capture.mjs humstage https://humstage.app cap2/humstage dark 14
KINDS=mobile           node capture.mjs humstage https://humstage.app cap/humstage dark 14
# ...repeat for each site and page listed in build-screens.mjs (boardSpec and legacy)

node build-screens.mjs   # writes public/screens/board/<slug>/*.webp and board/manifest.json (its flat public/screens/*.webp "legacy" output was for v1 and is no longer used)
```

`crawl.mjs <name> <startUrl> [maxPages]` walks a site's internal links, screenshots each page's first screen and scores how visual it is (image count and area per screen), so you can pick the pages worth capturing.

`capture.mjs <name> <url> <outdir> <schemes> [maxFrames]` takes, for each colour scheme, the first screen, one frame per viewport of scroll, and a full page. It scrolls the whole page first so lazy images and reveal animations have run.

Things learned the hard way:
- HumStage's homepage is driven by scroll, so a full-page shot is mostly empty pinned space. Its section frames are the record, not the full page.
- Imago's homepage video renders blank in a normal full-page shot. Run `capture.mjs` with `FULL_MODE=tall` (viewport as tall as the page) at 1x into `cap/`; `FULL_MODE=none` skips full pages.
- HumStage and DETECK ignore `prefers-color-scheme`. They have one look, so they get one set of captures.
- HarmonyKloud: public marketing site only. Leave out any frame that shows product UI or names a person (desktop frames 02, 03, 07 and mobile frame 03 on the 2026-12-18 layout). Re-check the frame numbers by eye after every capture; they move when the site changes.
- Basescan sits behind a bot check and can't be captured headless.
- MktPulz isn't deployed. Its captures come from a local build on port 3400, with sample content loaded through its `db:sample` script for a signed-up account. Before capturing:
  - click "Only what's needed" on the cookie banner;
  - hide `nextjs-portal`, Next's dev badge;
  - skip the pages that are only empty states (courses, events, videos, booking).

