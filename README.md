# BannerDuo

Two lines. One impression.

A browser-based banner editor for 40 placements and custom dimensions. Visitors can edit the example, remix one of 60 gallery designs across 10 categories, or paste their own ideas. They can save a full-size PNG or JPG without signing in.

![A banner exported from BannerDuo](src/app/opengraph-image.png)

## Run locally

Use Node.js 24 and pnpm 11.12.0. The project includes a pnpm lockfile and an `.nvmrc`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). No API keys, database, or external AI provider are required. Fonts and artwork ship with the app.

## Deploy to Vercel

1. Push this repository when ready and import it into Vercel. Select the repository root containing `package.json` and the Next.js framework preset.
2. Select Node.js 24.x. Use the default Next.js build and output settings. To match the pinned pnpm version exactly, set `ENABLE_EXPERIMENTAL_COREPACK=1` in the project environment. See [Vercel package managers](https://vercel.com/docs/package-managers) and [Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).
3. If the production URL differs from `https://bannerduo.com`, set `NEXT_PUBLIC_SITE_URL` to the final HTTPS origin before building. It sets canonical URLs, the sitemap, robots and social metadata.
4. Feedback and platform requests open a draft issue for the visitor to review. The default destination is `https://github.com/MeerUzairWasHere/banner-duo/issues/new`. Confirm the tracker is public and accepts issues or set `NEXT_PUBLIC_ISSUE_URL` to a public GitHub issue form.
5. Check a preview deployment on a phone and a desktop before promoting it. Test the editor, gallery, size guide, a platform page, the privacy control and an actual download. Add the custom domain in Vercel when ready.

All public pages are prerendered by Next.js. The standard Vercel Next.js integration works without a custom server or output directory override.

## Usage counts

The homepage opens the editor directly. Below it, the guide and FAQ explain the workflow. The site footer links to [About](http://localhost:3000/about), the creator, GitHub, feedback and [Privacy](http://localhost:3000/privacy).

On the first visible visit each UTC day, the browser checks `bannerduo.usage.v1` in local storage. It stores the day locally and sends either `first-visit` or `return-visit`. The Privacy checkbox saves `off` instead. Do Not Track, Global Privacy Control and blocked storage also disable counting. A returning browser is an estimate. Clearing storage or using another device starts a new history.

The editor sends `download-png` or `download-jpg` when it starts a download, and `share` after the share sheet resolves successfully. The browser cannot confirm a file was written to disk. Canceled shares, warnings and failed encodes do not count. The same-origin request to `/api/usage` carries one allowed event name, with cookies and referrer omitted. The app never adds an identifier, draft content, photo or filename.

### Read the report

- **Local development** — Run `pnpm run usage .next/dev/logs/next-development.log` from the project root while the development server is running. These counts include local tests.
- **Default** — Search [runtime logs](https://vercel.com/docs/logs/runtime) for `bannerduo.usage`. To summarize a saved text log by day, run `pnpm run usage path/to/runtime.log`. Log availability depends on the hosting plan.
- **Optional daily totals** — For longer reporting, connect [Upstash Redis on Vercel](https://upstash.com/docs/redis/howto/vercelintegration) with the server variables `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Use separate storage for production and previews to keep test activity out of production reports. Each daily hash expires 90 days after its last update. If a write fails, check the runtime logs for the missing events.
- **Read locally** — Set `KV_REST_API_URL` and preferably `KV_REST_API_READ_ONLY_TOKEN` in the ignored `.env.local` file. Run `pnpm run usage` for the past 28 days. Keep tokens server-side. There is no public reporting endpoint.

## Using the editor

- Select part of either line and press **B** or Cmd/Ctrl+B to emphasize a phrase. With no selection, **B** toggles the whole line.
- **Copy prompt** prepares text to paste into your own AI chat. **Paste ideas** expects exactly two lines per suggestion and a blank line between suggestions. Pick a pair to apply it.
- Switch placements without retyping. The text size slider adjusts the requested scale. Automatic fitting can reduce it to protect the copy. Try a shorter line if the warning persists.
- In **Style → Element**, select one of eight arrows or eight doodles. Pick S, M or L, flip the drawing horizontally, or choose an independent color. The chain button links the color back to your text. Use the switch to hide an element without losing your selection.
- **Safe area** shades estimated crop and avatar risks. **Full image** shows the artwork that will be saved. Edit the preview profile with the pencil or camera.
- Use Cmd/Ctrl+Z to undo or Cmd/Ctrl+Shift+Z to redo. **Reset** can restore the example or delete the local draft and its history. Favorites are managed separately in the gallery.

## Checks

```sh
pnpm exec playwright install chromium webkit
pnpm check
```

The check script runs ESLint, TypeScript, Vitest, a production build, and Playwright against a temporary production server on port 3245. Use `pnpm test` for unit tests alone. Run `pnpm build` before running `pnpm test:e2e` separately.

The browser matrix checks font measurements, bounds and avatar intersections for 60 designs across 40 placements, including the 420 core combinations. It also checks each of the 16 elements across all 40 placements and encodes the illustrated example at each destination size. Interaction tests exercise actual saved files, history, local storage, keyboard formatting, blocked clipboard access, font and encoding errors, and mobile layouts.

## Implementation

- Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Radix UI, Lucide and Motion power the interface. Zustand holds the editor state. Zod validates sizes and persisted drafts.
- `src/data/catalog.json` contains the versioned catalog, platform sources, gallery, writing template and Teams regression fixture. Research-only entries stay out of the picker. The local copy includes the [Bluesky banner byte limit](https://github.com/bluesky-social/atproto/blob/main/lexicons/app/bsky/actor/profile.json). The [GitHub upload guide](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview) documents its strict limit.
- `src/lib/geometry.ts` computes device windows and profile masks in export pixels. `render.ts` measures and draws text after fonts load. `painting.ts` draws the scene and selected element. The vector paths in `elements.ts` are shared by the artwork, gallery and picker. `download.ts` checks dimensions, encodes the same artwork and offers JPG compression when needed. Guides, profile photos and device frames stay outside the canvas.
- `src/lib/studio.tsx` saves the draft and favorites under `bannerduo.v1` in localStorage. History and preview details, including an optional photo, stay in memory. Copying a prompt requires a click. The app never reads the clipboard in the background.
- The header and post-export prompt link to GitHub. The prompt appears once per browser, recorded under `bannerduo.githubPrompt.v1` in localStorage. The `/api/github-stars` route reads the cached public [Shields.io star badge](https://shields.io/badges/git-hub-repo-stars) and falls back to GitHub’s repository API if the badge is missing or abbreviated. The route revalidates every five minutes. Visible tabs refresh automatically and can display the last verified count from localStorage for up to 24 hours during outages. No token is required.
- `src/app/[maker]` creates a page per placement. The directory at `/sizes` links to each of these, including [LinkedIn](http://localhost:3000/linkedin-banner-maker) and [Teams](http://localhost:3000/teams-banner-maker).
- [Artwork notes](docs/artwork.md) describe the optional Dusk illustration and the social sharing preview.

## Preview accuracy and release checks

The catalog combines provider recommendations, third-party guidance and derived sizes. It does not contain verified current screen captures for these placements. The app labels device previews as estimates. The Teams crop test uses older, anonymized geometry and does not validate the newer 680 × 275 upload.

Before claiming device accuracy, use authorized test accounts to check LinkedIn profile and Page, Teams Storyline, Facebook profile and Page, X profile and YouTube channel. Compare the same uploaded artwork on desktop and phone, and on TV for YouTube. Record the device, date, app version and anonymized crop and avatar geometry. Update the relevant model and tests before changing the estimate label. Recheck file limits and accepted formats when platform guidance changes.

Custom dimensions are whole numbers from 64 to 8,192 pixels per edge, up to 16 million pixels total. Browser memory limits can vary. Unusual scripts and emoji use local font fallback when necessary. Glyph detection and sampled contrast warnings are approximate.
