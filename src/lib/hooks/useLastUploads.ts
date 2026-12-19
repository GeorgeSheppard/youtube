import { fetchLastUpload } from "@/api/endpoints";
import type { Channel } from "@/api/types";
import { useAccessToken } from "@/auth/useAuth";
import { useQueries } from "@tanstack/react-query";

/** When each channel last uploaded. 1 unit per channel, cached for a day. */
export const useLastUploads = (channels: Channel[]) => {
  const token = useAccessToken();
  const results = useQueries({
    queries: channels.map((channel) => ({
      queryKey: ["lastUpload", channel.id],
      queryFn: () => fetchLastUpload(token, channel.id),
      staleTime: 24 * 60 * 60 * 1000,
    })),
  });

  const byChannel = new Map<string, { date: string | null; isLoading: boolean; failed: boolean }>();
  channels.forEach((channel, i) => {
    const q = results[i];
    byChannel.set(channel.id, {
      date: q?.data ?? null,
      isLoading: !!q?.isPending,
      failed: !!q?.isError,
    });
  });
  return byChannel;
};
