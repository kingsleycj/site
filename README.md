# Kingsley Nweke — portfolio (v2, "Backstage")

Software engineer in Lagos, co-founder of HumStage. A dark broadcast control room: a dithered projection on the stage, a reel of every product, and one draggable board that holds them all. Next.js 16, TypeScript, Tailwind 4, hand-written WebGL2, on Vercel.

## Run

```bash
npm install
npm run dev        # http://localhost:3000 (generates screen variants first)
```

## Check and build

```bash
npm run check      # typecheck + lint + tests (content rules, screens, contrast, toolkit, routes)
npm run build      # production build; every route is prerendered
npm start
```

## Assets

```bash
npm run screens    # w600 / w1200 variants of every board screen (git-ignored, also runs before dev and build)
npm run poster     # the dithered portrait poster, shader textures and share-image portrait
```

Re-capturing the live sites: `docs/capture/README.md`. The video loops in `public/video/` were recorded the same way (Playwright outside the repo, encoded with ffmpeg).

## Deploy

Push to the Git remote connected to the Vercel project. Defaults are enough (framework Next.js, `npm run build`). No environment variables.

## Where things live

- `content/` — every word and number, typed. Edit copy here, never in components.
- `app/globals.css` — tokens and global effects; `app/styles/` — reel, board and page styles.
- `lib/gl/` — the WebGL2 projection and board renderer. `lib/board/` — the board's world layout.
- `DESIGN.md` design system · `PRODUCT.md` product truth · `CLAUDE.md` conventions · `SUGGESTIONS.md` things to confirm or reconsider · `docs/rebuild-prompt.md` the v2 brief.
