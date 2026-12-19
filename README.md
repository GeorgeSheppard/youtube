# youtube

A finite, curated YouTube feed for youtube.georgesheppard.dev: only the channels you subscribe to, filtered how you like, with an embedded player and no recommendations. It runs entirely in the browser. There is no backend and nothing is stored on a server.

## How it works

- Google Identity Services gives the page a 1-hour access token with the read-only YouTube scope. No client secret or API key is involved.
- The page calls the YouTube Data API v3 directly with that token.
- Settings and the watched list live in the browser's local storage.
- Cloudflare Workers serves the built static files (`wrangler.jsonc`, assets only).

## Google Cloud setup (once)

1. In your Google Cloud project, enable **YouTube Data API v3**.
2. Configure the **OAuth consent screen** (Google Auth Platform): user type External, publishing status **Testing**, and add your own Google account as a **test user**. Only test users can sign in.
3. Add the scope `https://www.googleapis.com/auth/youtube.readonly` under Data access.
4. Create an **OAuth client ID** of type **Web application** with these Authorised JavaScript origins:
   - `https://youtube.georgesheppard.dev`
   - `http://localhost:5173`
5. Copy the client ID into `.env.local`:

   ```
   VITE_GOOGLE_CLIENT_ID=1234567890-abc.apps.googleusercontent.com
   ```

The client ID is public by design and ends up in the built JavaScript.

## Develop

```
npm install
npm run dev
```

## Deploy

```
npx wrangler login
npm run deploy
```

This builds the site and deploys it to the `youtube.georgesheppard.dev` custom domain on Cloudflare.
