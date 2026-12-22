# youtube

A finite, curated YouTube feed for youtube.georgesheppard.dev: only the channels you subscribe to, filtered how you like, with an embedded player, a rationed search, and an end. It runs entirely in the browser. There's no backend, and nothing is stored anywhere but your browser.

- **Feed**: uploads from the last N days (1 to 30), grouped by day, newest first. When you reach the end, it says you're all caught up.
- **Filters**: hide Shorts, live and upcoming streams, past stream recordings and watched videos; minimum and maximum length; choose which subscribed channels appear.
- **Unsubscribe from a video**: the ⋮ menu on each video in the feed unsubscribes from its channel straight away.
- **Player**: embedded from youtube-nocookie.com, with related videos limited to the same channel and the end screen covered.
- **Search**: a daily cap (10 by default). Repeating a search is free.
- **Subscriptions**: see when each channel last uploaded, select the quiet ones, and unsubscribe in bulk. Unsubscribing, here or from the feed, is the only thing that asks Google for permission to manage your account, and only when you use it.

## Google Cloud setup (once)

1. In your Google Cloud project, enable **YouTube Data API v3**.
2. On the **OAuth consent screen** (Google Auth Platform), set the user type to External and leave the publishing status on **Testing**. Add your own Google account as a **test user**. Only test users can sign in.
3. Under Data access, add the scopes `https://www.googleapis.com/auth/youtube.readonly` and, for unsubscribing, `https://www.googleapis.com/auth/youtube`.
4. Create an **OAuth client ID** of type **Web application** with these Authorised JavaScript origins:
   - `https://youtube.georgesheppard.dev`
   - `http://localhost:5173`
5. Put the client ID in `.env.local`:

   ```
   VITE_GOOGLE_CLIENT_ID=1234567890-abc.apps.googleusercontent.com
   ```

The client ID is public by design and ends up in the built JavaScript.

## Develop

```
pnpm install
pnpm dev
pnpm test:e2e
```

## Deploy

```
pnpm wrangler login
pnpm deploy
```
