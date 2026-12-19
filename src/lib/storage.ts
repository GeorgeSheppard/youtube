import { useCallback, useSyncExternalStore } from "react";

/**
 * A tiny localStorage-backed store. Every component using the same key sees
 * the same value and re-renders when it changes, including from other tabs.
 */
export function createStoredValue<T>(key: string, fallback: T) {
  const listeners = new Set<() => void>();
  let cache: { raw: string | null; value: T } | null = null;

  const read = (): T => {
    const raw = localStorage.getItem(key);
    if (cache && cache.raw === raw) return cache.value;
    let value = fallback;
    if (raw !== null) {
      try {
        value = JSON.parse(raw) as T;
        if (isPlainObject(fallback) && isPlainObject(value)) {
          value = { ...fallback, ...value };
        }
      } catch {
        value = fallback;
      }
    }
    cache = { raw, value };
    return value;
  };

  const write = (next: T | ((prev: T) => T)) => {
    const value = typeof next === "function" ? (next as (prev: T) => T)(read()) : next;
    localStorage.setItem(key, JSON.stringify(value));
    listeners.forEach((listener) => listener());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => e.key === key && listener();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  const useValue = () => {
    const value = useSyncExternalStore(subscribe, read);
    const set = useCallback(write, []);
    return [value, set] as const;
  };

  return { read, write, useValue, clear: () => write(fallback) };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
