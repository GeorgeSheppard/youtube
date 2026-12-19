import { createLimiter } from "@/lib/limit";

const API = "https://www.googleapis.com/youtube/v3";
const limit = createLimiter(8);

export class YouTubeError extends Error {
  status: number;
  reason?: string;

  constructor(status: number, message: string, reason?: string) {
    super(message);
    this.status = status;
    this.reason = reason;
  }

  get isQuotaExceeded() {
    return this.reason === "quotaExceeded" || this.reason === "dailyLimitExceeded";
  }
}

/** Fired when Google rejects the token, so the auth layer can ask to sign in again. */
export const UNAUTHORIZED_EVENT = "youtube:unauthorized";

type Params = Record<string, string | number | undefined>;

export async function yt<T>(
  token: string,
  path: string,
  params: Params,
  method: "GET" | "DELETE" = "GET"
): Promise<T> {
  const url = new URL(`${API}/${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }

  return limit(async () => {
    const res = await fetch(url, { method, headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const error = new YouTubeError(
        res.status,
        body?.error?.message ?? res.statusText,
        body?.error?.errors?.[0]?.reason
      );
      if (res.status === 401) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
      throw error;
    }
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  });
}
