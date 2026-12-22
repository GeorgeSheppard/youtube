import { unsubscribe } from "@/api/endpoints";
import type { Channel } from "@/api/types";
import { useAccessToken } from "@/auth/useAuth";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useSettings } from "./useSettings";

interface Progress {
  done: number;
  total: number;
}

/**
 * Unsubscribes from channels one at a time, removing each from the cached
 * subscription list as it goes. Stops at the first failure.
 */
export const useUnsubscribe = () => {
  const token = useAccessToken();
  const queryClient = useQueryClient();
  const { settings, update } = useSettings();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [lastResult, setLastResult] = useState<number | null>(null);

  /** Pass `accessToken` when permission was only just granted, before a re-render. */
  const run = async (channels: Channel[], accessToken = token) => {
    setError(null);
    setLastResult(null);
    setProgress({ done: 0, total: channels.length });
    const removed = new Set<string>();
    try {
      for (const channel of channels) {
        await unsubscribe(accessToken, channel.subscriptionId);
        removed.add(channel.id);
        queryClient.setQueryData<Channel[]>(["subscriptions"], (prev) =>
          prev?.filter((c) => c.id !== channel.id)
        );
        setProgress({ done: removed.size, total: channels.length });
      }
    } catch (e) {
      setError(e);
    } finally {
      if (removed.size > 0) {
        update({ hiddenChannels: settings.hiddenChannels.filter((id) => !removed.has(id)) });
      }
      setLastResult(removed.size);
      setProgress(null);
    }
    return removed;
  };

  return { run, progress, error, lastResult, isRunning: progress !== null };
};
