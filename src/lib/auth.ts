// Browser-only Google sign-in using Google Identity Services' token flow.
// No backend and no client secret: Google hands the page a short-lived
// access token (about 1 hour) that is kept in memory only.

const SCOPE = 'https://www.googleapis.com/auth/youtube.readonly'
const GIS_SRC = 'https://accounts.google.com/gsi/client'

export interface Token {
  accessToken: string
  expiresAt: number
}

let gisLoaded: Promise<void> | null = null

function loadGis(): Promise<void> {
  gisLoaded ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = GIS_SRC
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('Could not load Google sign-in'))
    document.head.appendChild(s)
  })
  return gisLoaded
}

export async function requestToken(clientId: string, interactive: boolean): Promise<Token> {
  await loadGis()
  return new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      // An empty prompt reuses an existing Google session without a consent screen.
      prompt: interactive ? 'consent' : '',
      callback: (res) => {
        if (res.error || !res.access_token) {
          reject(new Error(res.error_description || res.error || 'Sign-in failed'))
          return
        }
        resolve({
          accessToken: res.access_token,
          expiresAt: Date.now() + Number(res.expires_in) * 1000,
        })
      },
      error_callback: (err) => reject(new Error(err.message || err.type)),
    })
    client.requestAccessToken()
  })
}

export function revoke(token: Token): void {
  google.accounts.oauth2.revoke(token.accessToken, () => {})
}
