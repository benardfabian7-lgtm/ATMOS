"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

export function useStoredJson<T>(
  key: string,
  fallback: T,
): [T, (nextValue: T) => boolean] {
  const fallbackJson = JSON.stringify(fallback);

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const onStorage = (event: StorageEvent) => {
        if (event.key === key || event.key === null) onStoreChange();
      };
      const onLocalStorage = (event: Event) => {
        if ((event as CustomEvent<string>).detail === key) onStoreChange();
      };
      window.addEventListener("storage", onStorage);
      window.addEventListener("atmos:storage", onLocalStorage);
      return () => {
        window.removeEventListener("storage", onStorage);
        window.removeEventListener("atmos:storage", onLocalStorage);
      };
    },
    [key],
  );

  const getSnapshot = useCallback(() => {
    try {
      return window.localStorage.getItem(key) ?? fallbackJson;
    } catch {
      return fallbackJson;
    }
  }, [fallbackJson, key]);

  const getServerSnapshot = useCallback(() => fallbackJson, [fallbackJson]);
  const rawValue = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const value = useMemo(() => {
    try {
      return JSON.parse(rawValue) as T;
    } catch {
      return JSON.parse(fallbackJson) as T;
    }
  }, [fallbackJson, rawValue]);

  const setValue = useCallback(
    (nextValue: T) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(nextValue));
        window.dispatchEvent(new CustomEvent("atmos:storage", { detail: key }));
        return true;
      } catch {
        return false;
      }
    },
    [key],
  );

  return [value, setValue];
}
