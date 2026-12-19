import { fetchVideos } from "@/api/endpoints";
import type { Video } from "@/api/types";
import { useAccessToken } from "@/auth/useAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";

/** One video's details. Uses the feed or search cache when it already has it. */
export const useVideo = (id: string | undefined) => {
  const token = useAccessToken();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["video", id],
    enabled: !!id,
    staleTime: 60 * 60 * 1000,
    initialData: () => {
      for (const [, data] of queryClient.getQueriesData<Video[]>({ queryKey: ["uploads"] })) {
        const hit = data?.find((v) => v.id === id);
        if (hit) return hit;
      }
      for (const [, data] of queryClient.getQueriesData<Video[]>({ queryKey: ["search"] })) {
        const hit = data?.find((v) => v.id === id);
        if (hit) return hit;
      }
      return undefined;
    },
    queryFn: async () => {
      const [video] = await fetchVideos(token, [id!]);
      if (!video) throw new Error("This video isn't available.");
      return video;
    },
  });
};
