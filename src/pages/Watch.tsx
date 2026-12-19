import { DisplayError } from "@/components/DisplayError";
import { Player } from "@/components/Player/Player";
import { Button } from "@/components/ui/button";
import { formatDuration, timeAgo } from "@/lib/duration";
import { useVideo } from "@/lib/hooks/useVideo";
import { useWatched } from "@/lib/hooks/useWatched";
import { ArrowLeftIcon, CheckIcon, EyeOffIcon } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";

export const Watch = () => {
  const { videoId } = useParams();
  const { data: video, error } = useVideo(videoId);
  const { isWatched, setIsWatched } = useWatched();
  const [showDescription, setShowDescription] = useState(false);
  const watched = videoId ? isWatched(videoId) : false;

  if (!videoId) return null;

  return (
    <div className="flex flex-col gap-4 max-w-5xl mx-auto">
      <Link
        to="/"
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground w-fit"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Back to feed
      </Link>

      <Player videoId={videoId} onWatched={() => setIsWatched(videoId, true)} />

      {error && <DisplayError error={error} />}
      {video && (
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold leading-snug">{video.title}</h1>
              <p className="text-sm text-muted-foreground">
                {video.channelTitle} · {timeAgo(video.publishedAt)}
                {video.durationSeconds > 0 && ` · ${formatDuration(video.durationSeconds)}`}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsWatched(videoId, !watched)}
            >
              {watched ? <EyeOffIcon /> : <CheckIcon />}
              {watched ? "Mark as unwatched" : "Mark as watched"}
            </Button>
          </div>
          {video.description && (
            <div className="rounded-lg bg-muted p-4 text-sm">
              {showDescription ? (
                <p className="whitespace-pre-wrap break-words">{video.description}</p>
              ) : (
                <p className="line-clamp-2 whitespace-pre-wrap break-words">{video.description}</p>
              )}
              <button
                className="mt-2 font-medium hover:underline"
                onClick={() => setShowDescription((s) => !s)}
              >
                {showDescription ? "Show less" : "Show more"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
