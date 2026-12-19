export interface Channel {
  id: string;
  /** The subscription's own id, needed to unsubscribe. */
  subscriptionId: string;
  title: string;
  thumbnail: string;
}

export type LiveState = "none" | "live" | "upcoming" | "past";

export interface Video {
  id: string;
  title: string;
  description: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  thumbnail: string;
  durationSeconds: number;
  liveState: LiveState;
  isShort: boolean;
}

interface Thumbnails {
  default?: { url: string };
  medium?: { url: string };
  high?: { url: string };
}

export interface SubscriptionsResponse {
  nextPageToken?: string;
  items: {
    id: string;
    snippet: {
      title: string;
      resourceId: { channelId: string };
      thumbnails: Thumbnails;
    };
  }[];
}

export interface PlaylistItemsResponse {
  nextPageToken?: string;
  items: {
    contentDetails: { videoId: string; videoPublishedAt?: string };
  }[];
}

export interface VideosResponse {
  items: {
    id: string;
    snippet: {
      title: string;
      description: string;
      channelId: string;
      channelTitle: string;
      publishedAt: string;
      liveBroadcastContent: "none" | "live" | "upcoming";
      thumbnails: Thumbnails;
    };
    contentDetails: { duration: string };
    liveStreamingDetails?: { actualStartTime?: string; scheduledStartTime?: string };
  }[];
}

export interface SearchResponse {
  items: { id: { videoId?: string } }[];
}
