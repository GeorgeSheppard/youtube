import { ArrowLeftIcon, RotateCcwIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../ui/button";
import { loadYouTubeIframeApi } from "./youtubeIframeApi";

/** Share of the video that counts as having watched it. */
const WATCHED_AT = 0.9;

interface PlayerProps {
  videoId: string;
  onWatched: () => void;
}

/**
 * The embedded YouTube player, from the privacy-enhanced domain with related
 * videos limited to the same channel. When a video ends, a cover hides
 * YouTube's end screen of suggestions.
 */
export const Player = ({ videoId, onWatched }: PlayerProps) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YT.Player | null>(null);
  const onWatchedRef = useRef(onWatched);
  onWatchedRef.current = onWatched;
  const [ended, setEnded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let reported = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    setEnded(false);
    setError(null);

    const markWatched = () => {
      if (reported) return;
      reported = true;
      onWatchedRef.current();
    };

    loadYouTubeIframeApi()
      .then((YTApi) => {
        if (cancelled || !mountRef.current) return;
        const target = document.createElement("div");
        mountRef.current.replaceChildren(target);
        playerRef.current = new YTApi.Player(target, {
          host: "https://www.youtube-nocookie.com",
          videoId,
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: 1,
            rel: 0,
            iv_load_policy: 3,
            playsinline: 1,
          },
          events: {
            onStateChange: (e) => {
              if (e.data === YTApi.PlayerState.ENDED) {
                setEnded(true);
                markWatched();
              } else if (e.data === YTApi.PlayerState.PLAYING) {
                setEnded(false);
              }
            },
            onError: () => setError("This video can't be played here."),
          },
        });
        timer = setInterval(() => {
          const player = playerRef.current;
          if (!player?.getDuration) return;
          const duration = player.getDuration();
          if (duration > 0 && player.getCurrentTime() / duration >= WATCHED_AT) markWatched();
        }, 5000);
      })
      .catch((e: Error) => setError(e.message));

    return () => {
      cancelled = true;
      clearInterval(timer);
      playerRef.current?.destroy?.();
      playerRef.current = null;
    };
  }, [videoId]);

  const replay = () => {
    playerRef.current?.seekTo(0, true);
    playerRef.current?.playVideo();
    setEnded(false);
  };

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
      <div ref={mountRef} className="absolute inset-0 [&>iframe]:h-full [&>iframe]:w-full" />
      {(ended || error) && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background/95 text-center"
          data-testid="player-cover"
        >
          <p className="text-lg font-medium">{error ?? "That's the end of the video."}</p>
          <div className="flex gap-2">
            <Button asChild>
              <Link to="/">
                <ArrowLeftIcon />
                Back to feed
              </Link>
            </Button>
            {!error && (
              <Button variant="outline" onClick={replay}>
                <RotateCcwIcon />
                Replay
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
