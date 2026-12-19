import { fetchSubscriptions } from "@/api/endpoints";
import { useAccessToken } from "@/auth/useAuth";
import { useQuery } from "@tanstack/react-query";

export const useSubscriptions = () => {
  const token = useAccessToken();
  return useQuery({
    queryKey: ["subscriptions"],
    queryFn: () => fetchSubscriptions(token),
    staleTime: 6 * 60 * 60 * 1000,
  });
};
