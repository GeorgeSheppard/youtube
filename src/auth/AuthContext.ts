import { createContext } from "react";

export type AuthState = {
  /** Present while signed in and the token hasn't expired. */
  accessToken: string | null;
  /** True when a previous session ran out, so the UI can say so. */
  expired: boolean;
  signIn: () => Promise<void>;
  /** True once Google has granted permission to manage the account (unsubscribe). */
  canManage: boolean;
  /** Asks Google for manage permission. Must be called from a click. */
  requestManageAccess: () => Promise<void>;
  signOut: () => void;
  error: string | null;
  isSigningIn: boolean;
};

export const AuthContext = createContext<AuthState | undefined>(undefined);
