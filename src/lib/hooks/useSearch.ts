import { searchVideos } from "@/api/endpoints";
import { useAccessToken } from "@/auth/useAuth";
import { useQuery } from "@tanstack/react-query";
import { useSearchAllowance } from "./useSearchAllowance";

/**
 * Runs a search for `query`. Repeat searches come from the cache and don't
 * count against the daily allowance; new ones do.
 */
export const useSearch = (query: string) => {
  const token = useAccessToken();
  const allowance = useSearchAllowance();
  const result = useQuery({
    queryKey: ["search", query.toLowerCase()],
    enabled: query.length > 0,
    staleTime: Infinity,
    // A retry would spend another search from the allowance.
    retry: false,
    queryFn: () => {
      allowance.consume();
      return searchVideos(token, query);
    },
  });
  return { ...result, allowance };
};
