// Thin wrapper over the YouTube Data API v3, authorised with the user's token.

const API = 'https://www.googleapis.com/youtube/v3'

export class YouTubeError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function yt<T>(
  token: string,
  path: string,
  params: Record<string, string | number>,
): Promise<T> {
  const url = new URL(`${API}/${path}`)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v))
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new YouTubeError(res.status, body?.error?.message ?? res.statusText)
  }
  return res.json() as Promise<T>
}

export interface Channel {
  id: string
  title: string
  thumbnail: string
}

interface SubscriptionsPage {
  nextPageToken?: string
  items: {
    snippet: {
      title: string
      resourceId: { channelId: string }
      thumbnails: { default?: { url: string } }
    }
  }[]
}

/** All channels the signed-in user subscribes to. Costs 1 quota unit per 50. */
export async function listSubscriptions(token: string): Promise<Channel[]> {
  const out: Channel[] = []
  let pageToken: string | undefined
  do {
    const page = await yt<SubscriptionsPage>(token, 'subscriptions', {
      part: 'snippet',
      mine: 'true',
      maxResults: 50,
      order: 'alphabetical',
      ...(pageToken ? { pageToken } : {}),
    })
    for (const item of page.items) {
      out.push({
        id: item.snippet.resourceId.channelId,
        title: item.snippet.title,
        thumbnail: item.snippet.thumbnails.default?.url ?? '',
      })
    }
    pageToken = page.nextPageToken
  } while (pageToken)
  return out
}
