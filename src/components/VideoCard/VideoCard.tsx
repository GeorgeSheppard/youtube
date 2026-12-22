import type { Video } from "@/api/types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDuration, timeAgo } from "@/lib/duration";
import { useWatched } from "@/lib/hooks/useWatched";
import { cn } from "@/lib/utils";
import { CheckIcon, EllipsisVerticalIcon, EyeOffIcon, UserMinusIcon } from "lucide-react";
import { Link } from "react-router-dom";

const actionClass =
  "shrink-0 h-8 w-8 rounded-md flex items-center justify-center text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 hover:bg-accent";

interface VideoActions {
  /** Unsubscribes from the video's channel. */
  onUnsubscribe: (video: Video) => void;
  unsubscribeDisabled: boolean;
}

const Badge = ({ video }: { video: Video }) => {
  if (video.liveState === "live")
    return <span className="bg-primary text-primary-foreground">LIVE</span>;
  if (video.liveState === "upcoming")
    return <span className="bg-black/80 text-white">UPCOMING</span>;
  return <span className="bg-black/80 text-white">{formatDuration(video.durationSeconds)}</span>;
};

export const VideoCard = ({
  video,
  onUnsubscribe,
  unsubscribeDisabled,
}: { video: Video } & VideoActions) => {
  const { isWatched, setIsWatched } = useWatched();
  const watched = isWatched(video.id);

  return (
    <article
      className={cn("group flex flex-col gap-2", watched && "opacity-50")}
      data-testid="video-card"
    >
      <Link to={`/watch/${video.id}`} className="relative block overflow-hidden rounded-lg bg-muted">
        <img
          src={video.thumbnail}
          alt=""
          loading="lazy"
          className="aspect-video w-full object-cover transition-transform group-hover:scale-[1.02]"
        />
        <div className="absolute bottom-1.5 right-1.5 text-xs font-medium [&>span]:rounded [&>span]:px-1.5 [&>span]:py-0.5">
          <Badge video={video} />
        </div>
      </Link>
      <div className="flex gap-2 justify-between">
        <div className="min-w-0">
          <Link to={`/watch/${video.id}`} className="line-clamp-2 font-medium leading-snug hover:underline">
            {video.title}
          </Link>
          <p className="text-sm text-muted-foreground truncate">
            {video.channelTitle} · {timeAgo(video.publishedAt)}
          </p>
        </div>
        <div className="flex shrink-0">
          <button
            className={actionClass}
            onClick={() => setIsWatched(video.id, !watched)}
            aria-label={watched ? "mark as unwatched" : "mark as watched"}
            title={watched ? "Mark as unwatched" : "Mark as watched"}
          >
            {watched ? <EyeOffIcon className="h-4 w-4" /> : <CheckIcon className="h-4 w-4" />}
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger className={actionClass} aria-label="more actions" title="More actions">
              <EllipsisVerticalIcon className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                disabled={unsubscribeDisabled}
                onSelect={() => onUnsubscribe(video)}
              >
                <UserMinusIcon />
                <span className="truncate">Unsubscribe from {video.channelTitle}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </article>
  );
};

export const VideoGrid = ({ videos, ...actions }: { videos: Video[] } & VideoActions) => (
  <div className="grid gap-x-4 gap-y-8 grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
    {videos.map((v) => (
      <VideoCard key={v.id} video={v} {...actions} />
    ))}
  </div>
);
