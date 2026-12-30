# BannerDuo

**Two lines. One impression.**

Make a banner for LinkedIn, YouTube, X, Microsoft Teams, and more. See where a profile photo or a mobile crop could hide your text, then download a full-size PNG or JPG. BannerDuo is free and open source. No account or watermark.

[Quick start](#quick-start) · [Gallery](#gallery) · [Deploy to Vercel](#deploy-to-vercel) · [Usage analytics](#usage-analytics) · [Contributing](#contributing)

![BannerDuo editor showing a LinkedIn profile in the default mobile preview, with a curved arrow pointing toward the profile photo](docs/editor.png)

## Quick start

Use Node.js 24 and pnpm 11.12.0, as specified in [`.nvmrc`](.nvmrc) and [`package.json`](package.json).

```sh
git clone https://github.com/MeerUzairWasHere/banner-duo.git
cd banner-duo
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The homepage opens straight into the editor. Fonts and artwork ship with the app, so you can start designing without API keys, a database, or an AI service. Links to app pages below use the local server.

## Make a banner

1. **Choose a size.** Pick one of 40 placements in the [size guide](http://localhost:3000/sizes) or enter custom dimensions. You can switch placements without retyping your text.
2. **Write two lines.** Select a phrase and press **Ctrl+B** or **Cmd+B** to emphasize it. With no selection, the **B** button toggles bold for the whole line.
3. **Style the design.** Pick one of five fonts and pair it with a preset background or a solid color. Add one of eight arrows or eight doodles. Resize it, flip it, or link its color to the text.
4. **Check the crop.** Mobile opens first when available. Switch to desktop or TV where supported. Turn on **Safe area** to see estimated crop and profile photo overlap.
5. **Export.** Check **Full image**, then download a PNG or JPG. The download includes only the artwork. Guides, device frames, and the preview profile stay out of the file. [See an example export](src/app/opengraph-image.png).

Custom sizes accept whole numbers from 64 to 8,192 pixels per side, up to 16 million pixels total. Device previews are estimates. Check the final crop on the platform before publishing.

<details>
<summary>Writing ideas, keyboard shortcuts, and drafts</summary>

- For writing help, use **Copy prompt** in the editor and paste it into your own AI chat. Bring the results back with **Paste ideas**, using two lines per suggestion and a blank line between suggestions. BannerDuo never reads your clipboard in the background.
- The editor can shrink text to fit the available space. If a warning persists, try a shorter line.
- Use **Ctrl+Z** or **Cmd+Z** to undo. Add **Shift** to redo. **Reset** can restore the example or delete your draft and history. Gallery favorites are managed separately.
- The browser saves the draft and favorites in local storage under `bannerduo.v1`. Undo history and preview profile details, including an optional photo, stay in memory.

</details>

## Gallery

Browse [60 editable designs](http://localhost:3000/gallery) across 10 categories. Search by keyword, filter by topic or style, save favorites, or try **Surprise me**. **Use this design** keeps your current banner size.

![Six gallery banners for creators, developers, product, data, writers, and everyday use](docs/gallery.png)

## Deploy to Vercel

1. Import the GitHub repository into Vercel. Select the directory containing `package.json` as the project root and use the default Next.js build and output settings.
2. Choose [Node.js 24.x](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions). To use the pinned pnpm version, set `ENABLE_EXPERIMENTAL_COREPACK=1` in the [Vercel project environment](https://vercel.com/docs/package-managers).
3. Set `NEXT_PUBLIC_SITE_URL` to your public HTTPS origin before building. Canonical URLs, the sitemap, robots, and social previews use this value. It defaults to `https://bannerduo.com`.
4. Confirm the [feedback tracker](https://github.com/MeerUzairWasHere/banner-duo/issues/new) accepts public issues. For a fork, set `NEXT_PUBLIC_ISSUE_URL` to your own public GitHub issue form. Visitors review the draft before submitting it.
5. Test a preview deployment on a phone and desktop. Check the editor, gallery, size guide, a placement page, the privacy setting, and a downloaded file before promoting to production.

## Usage analytics

**On Vercel, open the project's [runtime logs](https://vercel.com/docs/logs/runtime) and search for `bannerduo.usage`.** This is the default reporting method. The app has no built-in analytics dashboard.

Run these commands from the project root to see daily totals.

| Data source                                       | Command                                              |
| ------------------------------------------------- | ---------------------------------------------------- |
| Local development server, including test activity | `pnpm run usage .next/dev/logs/next-development.log` |
| Saved Vercel runtime log in plain text            | `pnpm run usage path/to/runtime.log`                 |
| Optional Redis storage, last 28 days              | `pnpm run usage`                                     |

The [report](scripts/usage.mjs) counts first visits, return visits, PNG and JPG downloads, and successful shares. Visits count once per browser per UTC day. Clearing local storage or switching devices starts a new history. Downloads count when they start. The browser cannot confirm that a file reached disk.

Visitors can opt out on the [Privacy page](http://localhost:3000/privacy). Do Not Track, Global Privacy Control, and blocked local storage also disable counting. The browser stores the last visit date or `off` under `bannerduo.usage.v1`. The request to [`/api/usage`](src/app/api/usage/route.ts) sends just an event name and omits cookies, the referrer, visitor IDs, banner text, photos, and filenames.

### Optional daily totals with Redis

For reporting beyond the available logs, connect [Upstash Redis to Vercel](https://upstash.com/docs/redis/howto/vercelintegration).

1. Set `KV_REST_API_URL` and `KV_REST_API_TOKEN` on the server. Use separate stores for production and preview deployments to keep test activity out of production totals.
2. To read production counts locally, put `KV_REST_API_URL` and `KV_REST_API_READ_ONLY_TOKEN` in the ignored `.env.local` file. Keep tokens out of source control and client code.
3. Run `pnpm run usage`. Each day's totals expire 90 days after the last update. With Redis enabled, only failed writes fall back to runtime logs.

## Contributing

[Open an issue](https://github.com/MeerUzairWasHere/banner-duo/issues/new) to suggest a placement, share a design idea, or report a bug. For crop issues, include the platform, device, browser or app version, and a screenshot with personal details hidden.

### Run the checks

```sh
pnpm exec playwright install chromium webkit
pnpm check
```

`pnpm check` runs ESLint, TypeScript, Vitest, a production build, and Playwright on port 3245. Use `pnpm test` for unit tests alone. Run `pnpm build` before running `pnpm test:e2e` separately.

The browser tests cover all 2,400 design and placement combinations, including 420 for the seven core placements. They also check all 16 elements across 40 placements, exported files, keyboard formatting, history, storage, mobile layouts, and error handling.

### Code guide

BannerDuo uses the Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, Radix UI, Lucide, and Motion. Zustand manages editor state, Zod validates saved data and dimensions, and the browser Canvas API renders the artwork.

| Area                                                                                                                                  | Where to start                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Placements, platform sources, gallery, and writing prompt                                                                             | [Catalog](src/data/catalog.json) and [picker logic](src/lib/catalog.ts)                                                                      |
| Placement pages such as [LinkedIn](http://localhost:3000/linkedin-banner-maker) and [Teams](http://localhost:3000/teams-banner-maker) | [Page generator](src/app/%5Bmaker%5D/page.tsx) and [size guide](src/app/sizes/page.tsx)                                                      |
| Device crops, profile masks, and text fitting                                                                                         | [Geometry](src/lib/geometry.ts) and [text layout](src/lib/render.ts)                                                                         |
| Backgrounds, arrows, doodles, and file encoding                                                                                       | [Painting](src/lib/painting.ts), [vector paths](src/lib/elements.ts), [downloads](src/lib/download.ts), and [artwork notes](docs/artwork.md) |
| Drafts, favorites, and usage preferences                                                                                              | [Editor state](src/lib/studio.tsx) and [usage events](src/lib/usage.ts)                                                                      |

<details>
<summary>How GitHub stars and the post-export prompt work</summary>

The [star count route](src/app/api/github-stars/route.ts) reads the public [Shields.io badge](https://shields.io/badges/git-hub-repo-stars) and falls back to the GitHub repository API when the count is unavailable or abbreviated. No token is required. The route revalidates every five minutes. During outages, visible tabs can show the last verified count for up to 24 hours.

The [GitHub prompt](src/lib/github.ts) invites visitors to star the repository and follow the creator after an export. It uses `bannerduo.githubPrompt.v1` in local storage to appear once per browser. With storage blocked, it can appear once per page visit.

</details>

<details>
<summary>Preview accuracy and release checks</summary>

The catalog combines provider recommendations, third-party guidance, and derived sizes. Research-only entries stay out of the picker. The Teams regression fixture uses older, anonymized geometry and does not validate the newer 680 × 275 upload.

Before changing the estimate label, compare the same upload on desktop and phone for LinkedIn profile and Page, Teams Storyline, Facebook profile and Page, X profile, and YouTube channel. Check TV for YouTube too. Use authorized test accounts and record the date, device, app version, and anonymized crop and avatar geometry. Update the corresponding model and tests.

Recheck format and file size limits against provider guidance, including the [Bluesky profile schema](https://github.com/bluesky-social/atproto/blob/main/lexicons/app/bsky/actor/profile.json) and [GitHub social preview guide](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview). Browser memory limits vary. Some scripts and emoji use local fallback fonts. Glyph detection and contrast warnings are approximate.

</details>

## License

[MIT](LICENSE) © [Meer Uzair](https://github.com/MeerUzairWasHere). If BannerDuo helped you make a banner, [star the repository](https://github.com/MeerUzairWasHere/banner-duo) to bookmark it.
