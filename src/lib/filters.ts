import type { Video } from "@/api/types";
import type { Settings } from "./hooks/useSettings";

type FilterSettings = Pick<
  Settings,
  "hideShorts" | "hideLive" | "hidePastStreams" | "hideWatched" | "minMinutes" | "maxMinutes"
>;

/** Applies the feed filters. Live and upcoming streams have no length, so length limits skip them. */
export function filterVideos(
  videos: Video[],
  settings: FilterSettings,
  isWatched: (id: string) => boolean
): Video[] {
  const min = settings.minMinutes * 60;
  const max = settings.maxMinutes * 60;
  return videos.filter((v) => {
    if (settings.hideShorts && v.isShort) return false;
    if (settings.hideLive && (v.liveState === "live" || v.liveState === "upcoming")) return false;
    if (settings.hidePastStreams && v.liveState === "past") return false;
    if (settings.hideWatched && isWatched(v.id)) return false;
    const hasLength = v.liveState !== "live" && v.liveState !== "upcoming";
    if (hasLength && min > 0 && v.durationSeconds < min) return false;
    if (hasLength && max > 0 && v.durationSeconds > max) return false;
    return true;
  });
}
