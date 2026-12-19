import { YouTubeError } from "@/api/youtube";

/** A message fit to show the user for any error from the app. */
export const errorMessage = (error: unknown): string => {
  if (error instanceof YouTubeError) {
    if (error.isQuotaExceeded)
      return "YouTube's daily quota for this app is used up. It resets at midnight Pacific time (8 AM UK time).";
    if (error.status === 403) return `YouTube refused the request: ${error.message}`;
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
};
