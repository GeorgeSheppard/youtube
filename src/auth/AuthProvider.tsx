import { UNAUTHORIZED_EVENT } from "@/api/youtube";
import { clearPersistedCache, queryClient } from "@/api/queryClient";
import { PropsWithChildren, useCallback, useEffect, useState } from "react";
import { AuthContext } from "./AuthContext";
import { hasScope, MANAGE_SCOPE, requestToken, revokeToken, type Token } from "./google";

// The token lives in localStorage so every tab (and a refresh) shares one
// sign-in. Google's tokens last about an hour, after which it is dropped.
const STORAGE_KEY = "google-token";
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

function loadToken(): Token | null {
  try {
    const token = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Token | null;
    return token && token.expiresAt > Date.now() + 60_000 ? token : null;
  } catch {
    return null;
  }
}

export const AuthProvider = ({ children }: PropsWithChildren<object>) => {
  const [token, setToken] = useState<Token | null>(loadToken);
  const [expired, setExpired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const expire = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setToken(null);
    setExpired(true);
  }, []);

  // Follow sign-ins and sign-outs made in other tabs.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const next = loadToken();
      setToken(next);
      if (next) setExpired(false);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Drop the token a minute before Google does, and whenever Google rejects it.
  useEffect(() => {
    if (!token) return;
    const timer = setTimeout(expire, Math.max(0, token.expiresAt - Date.now() - 60_000));
    window.addEventListener(UNAUTHORIZED_EVENT, expire);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(UNAUTHORIZED_EVENT, expire);
    };
  }, [token, expire]);

  const authorize = async (extraScopes: string[]) => {
    if (!CLIENT_ID) {
      setError("VITE_GOOGLE_CLIENT_ID isn't set. Add it to .env.local and rebuild.");
      return;
    }
    setError(null);
    setIsSigningIn(true);
    try {
      const next = await requestToken(CLIENT_ID, extraScopes);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setToken(next);
      setExpired(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsSigningIn(false);
    }
  };

  const signIn = () => authorize([]);
  const requestManageAccess = () => authorize([MANAGE_SCOPE]);

  const signOut = () => {
    if (token) revokeToken(token);
    localStorage.removeItem(STORAGE_KEY);
    queryClient.clear();
    clearPersistedCache();
    setToken(null);
    setExpired(false);
  };

  return (
    <AuthContext.Provider
      value={{
        accessToken: token?.accessToken ?? null,
        expired,
        signIn,
        canManage: hasScope(token, MANAGE_SCOPE),
        requestManageAccess,
        signOut,
        error,
        isSigningIn,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
