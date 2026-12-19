import { createStoredValue } from "@/lib/storage";
import { useSettings } from "./useSettings";

/** Searches used on a given local day. */
interface Usage {
  day: string;
  count: number;
}

const today = () => new Date().toLocaleDateString("en-CA");

export const searchUsageStore = createStoredValue<Usage>("search-usage", {
  day: "",
  count: 0,
});

export class SearchLimitError extends Error {
  constructor() {
    super("You've used all of today's searches. They reset at midnight.");
  }
}

/** Counts one search against today's allowance, or throws if none are left. */
export function useSearchAllowance() {
  const [usage, setUsage] = searchUsageStore.useValue();
  const { settings } = useSettings();
  const used = usage.day === today() ? usage.count : 0;
  const remaining = Math.max(0, settings.dailySearchLimit - used);

  const consume = () => {
    const current = searchUsageStore.read();
    const count = current.day === today() ? current.count : 0;
    if (count >= settings.dailySearchLimit) throw new SearchLimitError();
    setUsage({ day: today(), count: count + 1 });
  };

  return { used, remaining, limit: settings.dailySearchLimit, consume };
}
