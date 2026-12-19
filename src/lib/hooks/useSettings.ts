import { createStoredValue } from "@/lib/storage";

export interface Settings {
  /** Only show videos from the last N days. The feed ends after that. */
  windowDays: number;
  hideShorts: boolean;
  /** Hide streams that are live now or scheduled. */
  hideLive: boolean;
  /** Hide recordings of finished live streams (can also catch premieres). */
  hidePastStreams: boolean;
  hideWatched: boolean;
  /** 0 means no limit. */
  minMinutes: number;
  maxMinutes: number;
  /** Subscribed channels left out of the feed. */
  hiddenChannels: string[];
  dailySearchLimit: number;
}

export const DEFAULT_SETTINGS: Settings = {
  windowDays: 7,
  hideShorts: true,
  hideLive: true,
  hidePastStreams: false,
  hideWatched: true,
  minMinutes: 0,
  maxMinutes: 0,
  hiddenChannels: [],
  dailySearchLimit: 10,
};

export const settingsStore = createStoredValue<Settings>("settings", DEFAULT_SETTINGS);

export const useSettings = () => {
  const [settings, setSettings] = settingsStore.useValue();
  const update = (patch: Partial<Settings>) =>
    setSettings((prev) => ({ ...prev, ...patch }));
  return { settings, update };
};
