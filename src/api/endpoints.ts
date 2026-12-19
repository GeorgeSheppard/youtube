import { parseDuration } from "@/lib/duration";
import type {
  Channel,
  PlaylistItemsResponse,
  SearchResponse,
  SubscriptionsResponse,
  Video,
  VideosResponse,
} from "./types";
import { yt, YouTubeError } from "./youtube";

// Quota costs (YouTube Data API v3): every list call below is 1 unit,
// except search.list which is 100 and subscriptions.delete which is 50.

/** Longest a Short can be. Anything longer is never treated as a Short. */
const MAX_SHORT_SECONDS = 180;

/** Every channel the signed-in user subscribes to. 1 unit per 50 channels. */
export async function fetchSubscriptions(token: string): Promise<Channel[]> {
  const channels: Channel[] = [];
  let pageToken: string | undefined;
  do {
    const page = await yt<SubscriptionsResponse>(token, "subscriptions", {
      part: "snippet",
      mine: "true",
      maxResults: 50,
      order: "alphabetical",
      pageToken,
    });
    for (const { id, snippet } of page.items) {
      channels.push({
        id: snippet.resourceId.channelId,
        subscriptionId: id,
        title: snippet.title,
        thumbnail: snippet.thumbnails.default?.url ?? "",
      });
    }
    pageToken = page.nextPageToken;
  } while (pageToken);
  return channels;
}

/**
 * Every channel has hidden playlists built from its id: UU… holds all uploads
 * and UUSH… holds only its Shorts. A missing playlist comes back as 404.
 */
function channelPlaylist(channelId: string, prefix: "UU" | "UUSH") {
  return prefix + channelId.slice(2);
}

async function fetchPlaylistVideoIds(
  token: string,
  playlistId: string,
  since: number,
  maxPages: number
): Promise<string[]> {
  const ids: string[] = [];
  let pageToken: string | undefined;
  for (let page = 0; page < maxPages; page++) {
    let res: PlaylistItemsResponse;
    try {
      res = await yt<PlaylistItemsResponse>(token, "playlistItems", {
        part: "contentDetails",
        playlistId,
        maxResults: 50,
        pageToken,
      });
    } catch (e) {
      if (e instanceof YouTubeError && e.status === 404) return ids;
      throw e;
    }
    let reachedOlder = false;
    for (const { contentDetails } of res.items) {
      const published = contentDetails.videoPublishedAt;
      if (!published) continue; // private or deleted
      if (new Date(published).getTime() < since) {
        reachedOlder = true;
        continue;
      }
      ids.push(contentDetails.videoId);
    }
    pageToken = res.nextPageToken;
    if (reachedOlder || !pageToken) break;
  }
  return ids;
}

/** When a channel last uploaded (ISO date), or null if it has no public videos. 1 unit. */
export async function fetchLastUpload(token: string, channelId: string): Promise<string | null> {
  try {
    const res = await yt<PlaylistItemsResponse>(token, "playlistItems", {
      part: "contentDetails",
      playlistId: channelPlaylist(channelId, "UU"),
      maxResults: 5,
    });
    const dates = res.items
      .map((item) => item.contentDetails.videoPublishedAt)
      .filter((d): d is string => !!d)
      .sort();
    return dates[dates.length - 1] ?? null;
  } catch (e) {
    if (e instanceof YouTubeError && e.status === 404) return null;
    throw e;
  }
}

/** Unsubscribes. Needs the manage scope. Costs 50 units. */
export async function unsubscribe(token: string, subscriptionId: string): Promise<void> {
  await yt<void>(token, "subscriptions", { id: subscriptionId }, "DELETE");
}

/** Full details for up to 50 videos per call, 1 unit per call. */
export async function fetchVideos(token: string, ids: string[]): Promise<Video[]> {
  const videos: Video[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const res = await yt<VideosResponse>(token, "videos", {
      part: "snippet,contentDetails,liveStreamingDetails",
      id: ids.slice(i, i + 50).join(","),
      maxResults: 50,
    });
    for (const item of res.items) {
      const { snippet } = item;
      const thumbs = snippet.thumbnails;
      videos.push({
        id: item.id,
        title: snippet.title,
        description: snippet.description,
        channelId: snippet.channelId,
        channelTitle: snippet.channelTitle,
        publishedAt: snippet.publishedAt,
        thumbnail: thumbs.high?.url ?? thumbs.medium?.url ?? thumbs.default?.url ?? "",
        durationSeconds: parseDuration(item.contentDetails.duration),
        liveState:
          snippet.liveBroadcastContent !== "none"
            ? snippet.liveBroadcastContent
            : item.liveStreamingDetails
              ? "past"
              : "none",
        isShort: false,
      });
    }
  }
  return videos;
}

/** Fallback guess for when the Shorts playlist can't be read. */
function looksLikeShort(video: Video) {
  return video.durationSeconds > 0 && video.durationSeconds <= 60;
}

/**
 * Recent uploads for one channel since `since` (ms). Costs 2 units, plus 1
 * when the channel has short videos that need checking against its Shorts list.
 */
export async function fetchChannelUploads(
  token: string,
  channelId: string,
  since: number
): Promise<Video[]> {
  const ids = await fetchPlaylistVideoIds(token, channelPlaylist(channelId, "UU"), since, 3);
  if (ids.length === 0) return [];
  const videos = await fetchVideos(token, ids);

  const candidates = videos.filter(
    (v) => v.liveState === "none" && v.durationSeconds <= MAX_SHORT_SECONDS
  );
  if (candidates.length > 0) {
    try {
      const shortIds = new Set(
        await fetchPlaylistVideoIds(token, channelPlaylist(channelId, "UUSH"), since, 1)
      );
      for (const v of candidates) v.isShort = shortIds.has(v.id);
    } catch {
      for (const v of candidates) v.isShort = looksLikeShort(v);
    }
  }
  return videos;
}

/** One search. Costs 101 units: 100 for the search and 1 for the details. */
export async function searchVideos(token: string, query: string): Promise<Video[]> {
  const res = await yt<SearchResponse>(token, "search", {
    part: "snippet",
    q: query,
    type: "video",
    maxResults: 25,
  });
  const ids = res.items.map((item) => item.id.videoId).filter((id): id is string => !!id);
  if (ids.length === 0) return [];
  const videos = await fetchVideos(token, ids);
  for (const v of videos) {
    v.isShort = looksLikeShort(v) || /#shorts?\b/i.test(v.title);
  }
  // videos.list doesn't keep the search ranking, so restore it.
  const rank = new Map(ids.map((id, i) => [id, i]));
  return videos.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
}
