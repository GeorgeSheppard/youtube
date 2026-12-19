import { fetchChannelUploads } from "@/api/endpoints";
import type { Video } from "@/api/types";
import { useAccessToken } from "@/auth/useAuth";
import { filterVideos } from "@/lib/filters";
import { useQueries } from "@tanstack/react-query";
import { useMemo } from "react";
import { useSettings } from "./useSettings";
import { useSubscriptions } from "./useSubscriptions";
import { useWatched } from "./useWatched";

const DAY = 24 * 60 * 60 * 1000;

/** Start of the feed window, rounded to the hour so the query key stays stable. */
function windowStart(days: number) {
  const hour = 60 * 60 * 1000;
  return Math.floor((Date.now() - days * DAY) / hour) * hour;
}

/**
 * Uploads from every included channel within the time window, newest first.
 * Each channel is its own cached query, so hiding or showing a channel
 * doesn't refetch the others.
 */
export const useFeed = () => {
  const token = useAccessToken();
  const { settings } = useSettings();
  const { isWatched, watched } = useWatched();
  const subscriptions = useSubscriptions();

  const channels = useMemo(() => {
    const hidden = new Set(settings.hiddenChannels);
    return (subscriptions.data ?? []).filter((c) => !hidden.has(c.id));
  }, [subscriptions.data, settings.hiddenChannels]);

  const days = settings.windowDays;

  const uploads = useQueries({
    queries: channels.map((channel) => ({
      queryKey: ["uploads", channel.id, days],
      queryFn: () => fetchChannelUploads(token, channel.id, windowStart(days)),
      staleTime: 30 * 60 * 1000,
    })),
  });

  const loaded = uploads.filter((q) => q.isSuccess || q.isError).length;
  const failed = uploads.filter((q) => q.isError);
  const dataKey = uploads.map((q) => q.dataUpdatedAt).join();

  const allVideos = useMemo(() => {
    const since = Date.now() - days * DAY;
    const seen = new Set<string>();
    const videos: Video[] = [];
    for (const q of uploads) {
      for (const v of q.data ?? []) {
        if (seen.has(v.id)) continue;
        seen.add(v.id);
        if (new Date(v.publishedAt).getTime() >= since || v.liveState === "upcoming") {
          videos.push(v);
        }
      }
    }
    return videos.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    // dataKey changes whenever any channel's data does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey, days]);

  const videos = useMemo(
    () => filterVideos(allVideos, settings, isWatched),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allVideos, settings, watched]
  );

  const refresh = () => {
    subscriptions.refetch();
    uploads.forEach((q) => q.refetch());
  };

  return {
    videos,
    hiddenCount: allVideos.length - videos.length,
    channelCount: channels.length,
    loadedChannels: loaded,
    isLoading: subscriptions.isPending || loaded < channels.length,
    subscriptionsError: subscriptions.error,
    errors: failed.map((q) => q.error),
    refresh,
    isRefreshing: subscriptions.isFetching || uploads.some((q) => q.isFetching),
  };
};
