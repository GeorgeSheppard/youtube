import { createStoredValue } from "@/lib/storage";

/** Video id to the time it was marked watched (ms). */
type Watched = Record<string, number>;

const KEEP_FOR_MS = 120 * 24 * 60 * 60 * 1000;

export const watchedStore = createStoredValue<Watched>("watched", {});

export const useWatched = () => {
  const [watched, setWatched] = watchedStore.useValue();

  const setIsWatched = (id: string, isWatched: boolean) =>
    setWatched((prev) => {
      const cutoff = Date.now() - KEEP_FOR_MS;
      const next: Watched = {};
      for (const [key, at] of Object.entries(prev)) {
        if (at > cutoff && key !== id) next[key] = at;
      }
      if (isWatched) next[id] = Date.now();
      return next;
    });

  return {
    watched,
    isWatched: (id: string) => id in watched,
    setIsWatched,
    clear: watchedStore.clear,
  };
};
