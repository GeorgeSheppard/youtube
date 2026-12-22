import type { Video } from "@/api/types";
import { useAuth } from "@/auth/useAuth";
import { errorMessage } from "@/lib/errors";
import { useState } from "react";
import { useSubscriptions } from "./useSubscriptions";
import { useUnsubscribe } from "./useUnsubscribe";

export interface Notice {
  kind: "working" | "done" | "failed";
  text: string;
}

/**
 * Unsubscribes from a video's channel in one step, first asking Google for
 * permission if it hasn't been given. `run` must be called from a click.
 */
export const useUnsubscribeFromVideo = () => {
  const { canManage, requestManageAccess, isSigningIn, error: authError } = useAuth();
  const { data: channels } = useSubscriptions();
  const unsubscribe = useUnsubscribe();
  const [target, setTarget] = useState<string | null>(null);

  const run = async (video: Video) => {
    const channel = channels?.find((c) => c.id === video.channelId);
    if (!channel) return;
    setTarget(channel.title);
    if (canManage) {
      await unsubscribe.run([channel]);
      return;
    }
    const accessToken = await requestManageAccess();
    if (accessToken) await unsubscribe.run([channel], accessToken);
  };

  const isBusy = isSigningIn || unsubscribe.isRunning;

  const getNotice = (): Notice | null => {
    if (target === null) return null;
    if (isSigningIn) return { kind: "working", text: "Waiting for permission from Google…" };
    if (unsubscribe.isRunning) return { kind: "working", text: `Unsubscribing from ${target}…` };
    const error = authError ?? (unsubscribe.error ? errorMessage(unsubscribe.error) : null);
    if (error) return { kind: "failed", text: `Couldn't unsubscribe from ${target}. ${error}` };
    if (unsubscribe.lastResult) return { kind: "done", text: `Unsubscribed from ${target}.` };
    return null;
  };

  return { run, isBusy, notice: getNotice(), dismiss: () => setTarget(null) };
};
