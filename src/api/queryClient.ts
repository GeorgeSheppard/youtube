import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { QueryClient } from "@tanstack/react-query";
import { YouTubeError } from "./youtube";

const DAY = 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Results are kept (and saved to localStorage) for a day so reloading
      // the page doesn't spend quota again.
      gcTime: DAY,
      refetchOnWindowFocus: false,
      retry: (count, error) =>
        count < 2 && !(error instanceof YouTubeError && error.status < 500),
    },
  },
});

const STORAGE_KEY = "query-cache";

export const persister = createSyncStoragePersister({
  storage: window.localStorage,
  key: STORAGE_KEY,
});

export const persistOptions = {
  persister,
  maxAge: DAY,
  // Bump when the shape of cached data changes.
  buster: "2",
};

export function clearPersistedCache() {
  localStorage.removeItem(STORAGE_KEY);
}
