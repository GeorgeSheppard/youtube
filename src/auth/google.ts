// Browser-only Google sign-in using Google Identity Services' token flow.
// No backend and no client secret: Google hands the page a short-lived
// access token (about an hour).

const SCOPE = "https://www.googleapis.com/auth/youtube.readonly";
const GIS_SRC = "https://accounts.google.com/gsi/client";

export interface Token {
  accessToken: string;
  expiresAt: number;
}

let gisLoaded: Promise<void> | null = null;

function loadGis(): Promise<void> {
  gisLoaded ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoaded = null;
      reject(new Error("Couldn't load Google sign-in. Check your connection."));
    };
    document.head.appendChild(script);
  });
  return gisLoaded;
}

/** Opens Google's sign-in popup. Must be called from a click. */
export async function requestToken(clientId: string): Promise<Token> {
  await loadGis();
  return new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      // Empty prompt: only show the consent screen if it's needed.
      prompt: "",
      callback: (res) => {
        if (res.error || !res.access_token) {
          reject(new Error(res.error_description || res.error || "Sign-in failed"));
          return;
        }
        resolve({
          accessToken: res.access_token,
          expiresAt: Date.now() + Number(res.expires_in) * 1000,
        });
      },
      error_callback: (err) =>
        reject(new Error(err.type === "popup_closed" ? "Sign-in was closed." : err.message)),
    });
    client.requestAccessToken();
  });
}

export function revokeToken(token: Token) {
  if (typeof google !== "undefined") google.accounts.oauth2.revoke(token.accessToken, () => {});
}
