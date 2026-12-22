# YouTube Feed Development Guide for Claude

A finite, curated YouTube feed served at `youtube.georgesheppard.dev`. It shows recent uploads from the channels the user subscribes to, filtered by their settings, with an embedded player and a rationed search. There is no backend: everything runs in the browser.

## Package Management with pnpm

This project uses **pnpm**.

```bash
pnpm install   # install dependencies
pnpm dev       # Vite dev server
pnpm build     # type-check and build to dist/
```

## Validating Changes

Always validate your changes before committing:

```bash
pnpm lint            # ESLint
pnpm build           # TypeScript + Vite build
pnpm typecheck:e2e   # type-check the Playwright tests
pnpm test:e2e        # Playwright end-to-end tests
```

The e2e tests mock every Google and YouTube request with `page.route()` (see `e2e/mocks.ts`), so they never need a real sign-in or API quota. `signIn()` plants a fake token in localStorage, `mockYouTube()` serves a fake Data API, and `mockPlayer()` replaces the IFrame Player API. If Playwright's own Chromium isn't installed, set `CHROME_PATH` to an installed Chrome.

## Architecture

- **Sign-in** (`src/auth/`): Google Identity Services' token flow. The browser gets a ~1 hour access token with the `youtube.readonly` scope, kept in localStorage so every tab shares it (other tabs follow sign-in and sign-out via the `storage` event). No client secret, no refresh token. When it expires or the API returns 401, the app shows the sign-in screen again.
- **Manage permission**: only unsubscribing (the Subscriptions page and the menu on each feed video) asks for the full `youtube` scope (`requestManageAccess`), and only when the user clicks to do it. Keep every other feature on the read-only scope.
- **API** (`src/api/`): `youtube.ts` is a fetch wrapper (at most 8 requests in flight). `endpoints.ts` has the calls and documents their quota cost.
- **Feed** (`src/lib/hooks/useFeed.ts`): one React Query per channel, reading the channel's `UU…` uploads playlist and then `videos.list` for details. Shorts are found by checking short videos against the channel's `UUSH…` Shorts playlist.
- **Cache**: React Query results are saved to localStorage for a day (`src/api/queryClient.ts`) so reloading doesn't spend quota. Bump `buster` when the cached data's shape changes.
- **Settings, watched history and search allowance** (`src/lib/hooks/`): localStorage via `createStoredValue` in `src/lib/storage.ts`.
- **Player** (`src/components/Player/`): YouTube IFrame Player API on `youtube-nocookie.com` with `rel=0`. A cover hides the end screen of suggestions. A video counts as watched at 90%.

## Quota

The YouTube Data API gives 10,000 units a day per Google Cloud project. Everything here costs 1 unit per call except `search.list`, which costs 100, and `subscriptions.delete`, which costs 50. A full feed refresh costs about 2 units per channel. Keep new features off `search.list` unless they go through the daily search allowance.

## Deployment

Cloudflare Workers, static assets only (`wrangler.jsonc`), on the `youtube.georgesheppard.dev` custom domain.

```bash
pnpm deploy   # build and wrangler deploy
```

`VITE_GOOGLE_CLIENT_ID` must be set at build time (`.env.local`, see `.env.example`).

## Configuration Files

- `vite.config.ts` - Vite configuration (`@` alias to `src`)
- `wrangler.jsonc` - Cloudflare Workers static assets and custom domain
- `playwright.config.ts` - e2e tests against the Vite dev server
- `tailwind.config.js`, `postcss.config.js`, `components.json` - Tailwind and shadcn/ui
- `eslint.config.js`, `tsconfig*.json` - linting and TypeScript
