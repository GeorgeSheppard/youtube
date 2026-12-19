import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { PropsWithChildren } from "react";
import { BrowserRouter } from "react-router-dom";
import { persistOptions, queryClient } from "./api/queryClient";
import { AuthProvider } from "./auth/AuthProvider";
import { initialThemeState } from "./components/Theme/ThemeContext";
import { ThemeProvider } from "./components/Theme/ThemeProvider";

export const Providers = ({ children }: PropsWithChildren<object>) => {
  return (
    <BrowserRouter>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <ReactQueryDevtools initialIsOpen={false} />
        <ThemeProvider defaultTheme={initialThemeState.theme} storageKey="theme-key">
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </PersistQueryClientProvider>
    </BrowserRouter>
  );
};
