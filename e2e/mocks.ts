import type { Page, Route } from "@playwright/test";

const HOUR = 60 * 60 * 1000;
export const hoursAgo = (h: number) => new Date(Date.now() - h * HOUR).toISOString();

export interface FakeVideo {
  id: string;
  title: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  /** ISO 8601, e.g. PT10M. */
  duration?: string;
  live?: "live" | "upcoming" | "past";
  short?: boolean;
}

export interface FakeChannel {
  id: string;
  title: string;
}

export interface FakeYouTube {
  channels: FakeChannel[];
  videos: FakeVideo[];
  /** Video ids returned by search.list, in rank order. */
  searchResults?: string[];
  /** Make every call fail with this reason (e.g. quotaExceeded). */
  failWith?: string;
}

const READ_SCOPE = "https://www.googleapis.com/auth/youtube.readonly";
const MANAGE_SCOPE = "https://www.googleapis.com/auth/youtube";

/**
 * Pretends the user is already signed in, by planting a token before the app
 * loads. Pass `canManage` for a token that also allows unsubscribing.
 */
export async function signIn(page: Page, { canManage = false } = {}) {
  const scope = canManage ? `${READ_SCOPE} ${MANAGE_SCOPE}` : READ_SCOPE;
  await page.addInitScript((scope) => {
    localStorage.setItem(
      "google-token",
      JSON.stringify({ accessToken: "test-token", expiresAt: Date.now() + 3600_000, scope })
    );
  }, scope);
}

/**
 * Replaces Google Identity Services with a stand-in for the permission popup.
 * It grants manage access, or closes without granting when `grant` is false.
 */
export async function mockGoogleSignIn(page: Page, { grant = true } = {}) {
  await page.route("https://accounts.google.com/gsi/client", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        window.google = { accounts: { oauth2: {
          initTokenClient: (opts) => ({
            requestAccessToken: () => setTimeout(() => ${grant}
              ? opts.callback({ access_token: "manage-token", expires_in: 3600, scope: opts.scope })
              : opts.error_callback({ type: "popup_closed" })),
          }),
          revoke: () => {},
        } } };
      `,
    })
  );
}

const json = (route: Route, status: number, body: unknown) =>
  route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

/**
 * Serves a fake YouTube Data API from `data`. Returns a counter of calls per
 * endpoint so tests can assert on quota use.
 */
export async function mockYouTube(page: Page, data: FakeYouTube) {
  const calls: Record<string, number> = {};
  /** Subscription ids deleted through the API, in order. */
  const unsubscribed: string[] = [];
  /** Authorization header of each of those deletes. */
  const unsubscribeAuth: (string | undefined)[] = [];

  await page.route("https://www.googleapis.com/youtube/v3/**", async (route) => {
    const url = new URL(route.request().url());
    const endpoint = url.pathname.split("/").pop()!;
    calls[endpoint] = (calls[endpoint] ?? 0) + 1;
    const params = url.searchParams;

    if (data.failWith) {
      return json(route, 403, {
        error: { message: "Request failed", errors: [{ reason: data.failWith }] },
      });
    }

    if (endpoint === "subscriptions" && route.request().method() === "DELETE") {
      unsubscribed.push(params.get("id")!);
      unsubscribeAuth.push(route.request().headers().authorization);
      return route.fulfill({ status: 204 });
    }

    if (endpoint === "subscriptions") {
      return json(route, 200, {
        items: data.channels
          .filter((c) => !unsubscribed.includes(`sub-${c.id}`))
          .map((c) => ({
          id: `sub-${c.id}`,
          snippet: {
            title: c.title,
            resourceId: { channelId: c.id },
            thumbnails: { default: { url: "https://i.ytimg.com/fake.jpg" } },
          },
        })),
      });
    }

    if (endpoint === "playlistItems") {
      const playlistId = params.get("playlistId")!;
      const isShorts = playlistId.startsWith("UUSH");
      const channelId = "UC" + playlistId.slice(isShorts ? 4 : 2);
      const items = data.videos
        .filter((v) => v.channelId === channelId && (!isShorts || v.short))
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
        .map((v) => ({ contentDetails: { videoId: v.id, videoPublishedAt: v.publishedAt } }));
      if (items.length === 0) return json(route, 404, { error: { message: "Not found" } });
      return json(route, 200, { items });
    }

    if (endpoint === "videos") {
      const ids = params.get("id")!.split(",");
      return json(route, 200, {
        items: data.videos
          .filter((v) => ids.includes(v.id))
          .map((v) => ({
            id: v.id,
            snippet: {
              title: v.title,
              description: `Description of ${v.title}`,
              channelId: v.channelId,
              channelTitle: v.channelTitle,
              publishedAt: v.publishedAt,
              liveBroadcastContent: v.live === "live" || v.live === "upcoming" ? v.live : "none",
              thumbnails: { high: { url: "https://i.ytimg.com/fake.jpg" } },
            },
            contentDetails: { duration: v.duration ?? "PT10M" },
            ...(v.live ? { liveStreamingDetails: {} } : {}),
          })),
      });
    }

    if (endpoint === "search") {
      return json(route, 200, {
        items: (data.searchResults ?? []).map((videoId) => ({ id: { videoId } })),
      });
    }

    return json(route, 404, { error: { message: `No mock for ${endpoint}` } });
  });

  // Thumbnails.
  await page.route("https://i.ytimg.com/**", (route) => route.fulfill({ status: 404 }));

  return Object.assign(calls, { unsubscribed, unsubscribeAuth });
}

/**
 * Replaces YouTube's IFrame API with a stand-in. The fake player is exposed
 * as window.__ytPlayer so tests can trigger player events.
 */
export async function mockPlayer(page: Page) {
  await page.route("https://www.youtube.com/iframe_api", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
        window.YT = {
          PlayerState: { ENDED: 0, PLAYING: 1 },
          Player: function (el, opts) {
            window.__ytPlayer = this;
            this.opts = opts;
            const fake = document.createElement("div");
            fake.dataset.testid = "fake-player";
            fake.dataset.videoId = opts.videoId;
            fake.dataset.host = opts.host;
            fake.dataset.rel = String(opts.playerVars.rel);
            el.replaceWith(fake);
            this.getDuration = () => 100;
            this.getCurrentTime = () => 0;
            this.seekTo = () => {};
            this.playVideo = () => {};
            this.destroy = () => {};
          },
        };
        setTimeout(() => window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady());
      `,
    })
  );
}

/** A small subscription list: two channels with a mix of videos. */
export function sampleData(): FakeYouTube {
  const a = { id: "UCalpha", title: "Alpha Channel" };
  const b = { id: "UCbeta", title: "Beta Channel" };
  const of = (c: FakeChannel) => ({ channelId: c.id, channelTitle: c.title });
  return {
    channels: [a, b],
    videos: [
      { id: "vid-new", title: "Fresh upload", publishedAt: hoursAgo(2), ...of(a) },
      { id: "vid-beta", title: "Beta long video", publishedAt: hoursAgo(30), duration: "PT45M", ...of(b) },
      { id: "vid-short", title: "Quick short", publishedAt: hoursAgo(3), duration: "PT40S", short: true, ...of(a) },
      { id: "vid-live", title: "Live right now", publishedAt: hoursAgo(1), duration: "P0D", live: "live", ...of(b) },
      { id: "vid-brief", title: "Two minute video", publishedAt: hoursAgo(5), duration: "PT2M", ...of(b) },
      { id: "vid-old", title: "Old video", publishedAt: hoursAgo(24 * 10), ...of(a) },
    ],
  };
}

/** Waits until the query cache (throttled to about once a second) has been saved for `key`. */
export async function waitForSavedCache(page: Page, key: string) {
  await page.waitForFunction(
    (k) => (localStorage.getItem("query-cache") ?? "").includes(`"${k}"`),
    key
  );
}
