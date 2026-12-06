import type {
  LocationData,
  ThemePreference,
  TimeFormat,
  Units,
  WindUnits,
} from "@/types/weather";

export interface AtmosSettings {
  units: Units;
  windUnits: WindUnits;
  theme: ThemePreference;
  reducedMotion: "system" | "reduced";
  timeFormat: TimeFormat;
}

export const DEFAULT_SETTINGS: AtmosSettings = {
  units: "metric",
  windUnits: "kmh",
  theme: "auto",
  reducedMotion: "system",
  timeFormat: "12",
};

export const FAVORITES_KEY = "atmos:favorites";
export const SETTINGS_KEY = "atmos:settings";
export const HISTORY_KEY = "atmos:search-history";
export const WEATHER_CACHE_KEY = "atmos:weather-cache";

export function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent("atmos:storage", { detail: key }));
}

export function addFavourite(location: LocationData) {
  const favorites = readJson<LocationData[]>(FAVORITES_KEY, []);
  if (favorites.some((item) => item.id === location.id)) return;
  writeJson(FAVORITES_KEY, [...favorites, location]);
}

export function removeFavourite(id: string) {
  const favorites = readJson<LocationData[]>(FAVORITES_KEY, []);
  writeJson(FAVORITES_KEY, favorites.filter((item) => item.id !== id));
}
