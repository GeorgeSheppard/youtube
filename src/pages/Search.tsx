import type { Video } from "@/api/types";
import { DisplayError } from "@/components/DisplayError";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDuration, timeAgo } from "@/lib/duration";
import { filterVideos } from "@/lib/filters";
import { useSearch } from "@/lib/hooks/useSearch";
import { useSettings } from "@/lib/hooks/useSettings";
import { useWatched } from "@/lib/hooks/useWatched";
import { SearchIcon } from "lucide-react";
import { FormEvent, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

const SearchResult = ({ video }: { video: Video }) => (
  <Link
    to={`/watch/${video.id}`}
    className="flex gap-4 rounded-lg p-2 -mx-2 hover:bg-secondary"
    data-testid="search-result"
  >
    <div className="relative w-64 shrink-0 overflow-hidden rounded-md bg-muted">
      <img src={video.thumbnail} alt="" loading="lazy" className="aspect-video w-full object-cover" />
      {video.durationSeconds > 0 && (
        <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 text-xs text-white">
          {formatDuration(video.durationSeconds)}
        </span>
      )}
    </div>
    <div className="min-w-0 py-1">
      <p className="font-medium leading-snug line-clamp-2">{video.title}</p>
      <p className="text-sm text-muted-foreground">
        {video.channelTitle} · {timeAgo(video.publishedAt)}
      </p>
      <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{video.description}</p>
    </div>
  </Link>
);

export const Search = () => {
  const [params, setParams] = useSearchParams();
  const query = (params.get("q") ?? "").trim();
  const [draft, setDraft] = useState(query);
  const { settings } = useSettings();
  const { isWatched } = useWatched();
  const { data, error, isFetching, allowance } = useSearch(query);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = draft.trim();
    if (q) setParams({ q });
  };

  const results = data
    ? filterVideos(
        data,
        { ...settings, hideWatched: false, minMinutes: 0, maxMinutes: 0 },
        isWatched
      )
    : [];

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <form onSubmit={submit} className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Search YouTube"
          aria-label="search"
          autoFocus
        />
        <Button type="submit" disabled={!draft.trim() || isFetching}>
          <SearchIcon />
          Search
        </Button>
      </form>
      <p className="text-xs text-muted-foreground" data-testid="search-allowance">
        {allowance.remaining} of {allowance.limit} searches left today. Repeating a search
        is free.
      </p>

      {error && <DisplayError error={error} />}
      {isFetching && <p className="text-muted-foreground">Searching…</p>}
      {data && !isFetching && (
        <div className="flex flex-col gap-2">
          {results.map((v) => (
            <SearchResult key={v.id} video={v} />
          ))}
          <p className="pt-6 text-center text-sm text-muted-foreground">
            {results.length === 0 ? "No results." : "That's the top results. No more pages."}
          </p>
        </div>
      )}
    </div>
  );
};
