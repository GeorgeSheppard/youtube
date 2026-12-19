import { useContext } from "react";
import { AuthContext } from "./AuthContext";

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};

/** The access token, for components that only render while signed in. */
export const useAccessToken = () => {
  const { accessToken } = useAuth();
  if (!accessToken) throw new Error("useAccessToken used while signed out");
  return accessToken;
};
