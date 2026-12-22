import type { Video } from "@/api/types";
import { CaughtUp } from "@/components/CaughtUp/CaughtUp";
import { DisplayError } from "@/components/DisplayError";
import { errorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { VideoGrid } from "@/components/VideoCard/VideoCard";
import { UnsubscribeNotice } from "@/components/UnsubscribeNotice/UnsubscribeNotice";
import { useFeed } from "@/lib/hooks/useFeed";
import { useSettings } from "@/lib/hooks/useSettings";
import { useUnsubscribeFromVideo } from "@/lib/hooks/useUnsubscribeFromVideo";
import { RefreshCwIcon } from "lucide-react";
import { Link } from "react-router-dom";

const dayLabel = (iso: string) => {
  const date = new Date(iso);
  const today = new Date();
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((startOf(today) - startOf(date)) / 86_400_000);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  return date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
};

const groupByDay = (videos: Video[]) => {
  const groups: { label: string; videos: Video[] }[] = [];
  for (const video of videos) {
    const label = video.liveState === "upcoming" ? "Upcoming" : dayLabel(video.publishedAt);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.videos.push(video);
    else groups.push({ label, videos: [video] });
  }
  return groups;
};

export const Feed = () => {
  const { settings } = useSettings();
  const feed = useFeed();
  const unsubscribe = useUnsubscribeFromVideo();

  if (feed.subscriptionsError) return <DisplayError error={feed.subscriptionsError} />;

  const subtitle = feed.isLoading
    ? `Checking ${feed.loadedChannels} of ${feed.channelCount || "your"} channels…`
    : `${feed.videos.length} ${feed.videos.length === 1 ? "video" : "videos"} from ${
        feed.channelCount
      } channels in the last ${settings.windowDays === 1 ? "day" : `${settings.windowDays} days`}`;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Your feed</h1>
          <p className="text-sm text-muted-foreground" data-testid="feed-summary">
            {subtitle}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={feed.refresh}
          disabled={feed.isRefreshing}
        >
          <RefreshCwIcon className={feed.isRefreshing ? "animate-spin" : undefined} />
          Refresh
        </Button>
      </div>

      {feed.errors.length > 0 && (
        <p className="text-sm text-destructive" role="alert">
          Couldn't load {feed.errors.length}{" "}
          {feed.errors.length === 1 ? "channel" : "channels"}: {errorMessage(feed.errors[0])}
        </p>
      )}

      {!feed.isLoading && feed.channelCount === 0 && (
        <p className="text-muted-foreground">
          No channels to show. Subscribe to some on YouTube, or turn some back on in{" "}
          <Link to="/settings" className="underline">
            Settings
          </Link>
          .
        </p>
      )}

      {groupByDay(feed.videos).map((group) => (
        <section key={group.label} className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {group.label}
          </h2>
          <VideoGrid
            videos={group.videos}
            onUnsubscribe={unsubscribe.run}
            unsubscribeDisabled={unsubscribe.isBusy}
          />
        </section>
      ))}

      {!feed.isLoading && feed.channelCount > 0 && (
        <CaughtUp days={settings.windowDays} hiddenCount={feed.hiddenCount} />
      )}

      {unsubscribe.notice && (
        <UnsubscribeNotice notice={unsubscribe.notice} onDismiss={unsubscribe.dismiss} />
      )}
    </div>
  );
};
