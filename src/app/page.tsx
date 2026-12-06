"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  AlertTriangle,
  CloudSun,
  Droplets,
  Heart,
  LocateFixed,
  MapPin,
  Menu,
  RefreshCw,
  Search,
  Settings,
  Sun,
  Sunrise,
  Sunset,
  ThermometerSun,
  Wind,
  X,
} from "lucide-react";
import type {
  LocationData,
  TimeFormat,
  WeatherAlert,
  WeatherData,
} from "@/types/weather";
import { getWeather } from "@/services/weather-service";
import { reverseGeocode, searchLocations } from "@/services/geocoding-service";
import { getWeatherAlerts } from "@/services/alerts-service";
import { getEnvironmentalState } from "@/engines/environmental-engine/environment";
import { convertTemperature, convertWind, weatherLabel } from "@/lib/weather-format";
import {
  DEFAULT_SETTINGS,
  FAVORITES_KEY,
  HISTORY_KEY,
  SETTINGS_KEY,
  WEATHER_CACHE_KEY,
  readJson,
  writeJson,
  type AtmosSettings,
} from "@/lib/storage";
import { useStoredJson } from "@/hooks/use-stored-json";
import { AtmosLogo } from "@/components/brand/atmos-logo";
import { FavoritesPanel } from "@/components/favorites/favorites-panel";
import { SettingsPanel } from "@/components/settings/settings-panel";

type ActivePanel = "search" | "favorites" | "settings" | null;

const DEFAULT_LOCATION: LocationData = {
  id: "2643743",
  name: "London",
  region: "England",
  country: "United Kingdom",
  countryCode: "GB",
  latitude: 51.5074,
  longitude: -0.1278,
  timezone: "Europe/London",
};

function formatLocalTime(value: string | null, timeFormat: TimeFormat = "12") {
  if (!value) return "—";
  const isoTime = value.match(/(?:T|\s)(\d{2}:\d{2})/);
  const clock = isoTime?.[1] ?? (/^\d{2}:\d{2}$/.test(value) ? value : null);
  if (!clock) return "—";
  const [rawHour, minute] = clock.split(":").map(Number);
  if (timeFormat === "24") return `${String(rawHour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const hour = rawHour % 12 || 12;
  return `${hour}:${String(minute).padStart(2, "0")} ${rawHour >= 12 ? "PM" : "AM"}`;
}

function formatDate(value: string) {
  const date = new Date(`${value}T12:00:00Z`);
  return new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", timeZone: "UTC" }).format(date);
}

function formatClock(instant: Date, timezone: string, timeFormat: TimeFormat) {
  try {
    return new Intl.DateTimeFormat("en", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: timeFormat === "24" ? "h23" : "h12",
    }).format(instant);
  } catch {
    return "—";
  }
}

function normalizeSettings(value: Partial<AtmosSettings>): AtmosSettings {
  return {
    units: value.units === "imperial" ? "imperial" : "metric",
    windUnits:
      value.windUnits === "ms" || value.windUnits === "mph" ? value.windUnits : "kmh",
    theme:
      value.theme === "light" || value.theme === "dark" ? value.theme : "auto",
    timeFormat: value.timeFormat === "24" ? "24" : "12",
    reducedMotion: value.reducedMotion === "reduced" ? "reduced" : "system",
  };
}

export default function Home() {
  const [location, setLocation] = useState<LocationData>(DEFAULT_LOCATION);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [storedSettings, saveSettings] = useStoredJson<AtmosSettings>(
    SETTINGS_KEY,
    DEFAULT_SETTINGS,
  );
  const settings = normalizeSettings(storedSettings);
  const { units, windUnits, theme, timeFormat, reducedMotion } = settings;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const searchOpen = activePanel === "search";
  const favoritesOpen = activePanel === "favorites";
  const settingsOpen = activePanel === "settings";
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<LocationData[]>([]);
  const [searching, setSearching] = useState(false);
  const [favourites, saveFavourites] = useStoredJson<LocationData[]>(FAVORITES_KEY, []);
  const [locationNotice, setLocationNotice] = useState(true);
  const [locating, setLocating] = useState(false);
  const [offline, setOffline] = useState(false);
  const [alerts, setAlerts] = useState<WeatherAlert[]>([]);
  const [searchHistory, saveSearchHistory] = useStoredJson<LocationData[]>(HISTORY_KEY, []);
  const [settingsMessage, setSettingsMessage] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const focusReturnRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const updateConnectivity = () => setOffline(!navigator.onLine);
    updateConnectivity();
    window.addEventListener("online", updateConnectivity);
    window.addEventListener("offline", updateConnectivity);
    document.documentElement.classList.toggle("reduced-motion", reducedMotion === "reduced");
    return () => {
      window.removeEventListener("online", updateConnectivity);
      window.removeEventListener("offline", updateConnectivity);
    };
  }, [reducedMotion]);

  useEffect(() => {
    const firstTick = window.setTimeout(() => setNow(new Date()), 0);
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => {
      window.clearTimeout(firstTick);
      window.clearInterval(timer);
    };
  }, []);

  const panelOpen = activePanel !== null;
  useEffect(() => {
    if (!panelOpen) return;
    const root = document.documentElement;
    const body = document.body;
    const previousRootOverflow = root.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    const previousOverscroll = body.style.overscrollBehavior;
    root.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";

    return () => {
      root.style.overflow = previousRootOverflow;
      body.style.overflow = previousBodyOverflow;
      body.style.overscrollBehavior = previousOverscroll;
    };
  }, [panelOpen]);

  useEffect(() => {
    if (!activePanel) {
      const previousFocus = focusReturnRef.current;
      if (previousFocus?.isConnected) previousFocus.focus();
      focusReturnRef.current = null;
      return;
    }

    if (!focusReturnRef.current && document.activeElement instanceof HTMLElement) {
      focusReturnRef.current = document.activeElement;
    }
    const panel = dialogRef.current;
    const focusTarget = activePanel === "search"
      ? panel?.querySelector<HTMLElement>("input")
      : panel?.querySelector<HTMLElement>("button, input, [tabindex]:not([tabindex='-1'])");
    focusTarget?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActivePanel(null);
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex='-1'])",
        ),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [activePanel]);

  useEffect(() => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    const cache = readJson<Record<string, WeatherData>>(WEATHER_CACHE_KEY, {});
    if (cache[location.id]) {
      Promise.resolve().then(() => setWeather(cache[location.id]));
    }
    getWeather(location, controller.signal)
      .then((nextWeather) => {
        setWeather(nextWeather);
        const nextCache = readJson<Record<string, WeatherData>>(WEATHER_CACHE_KEY, {});
        writeJson(WEATHER_CACHE_KEY, { ...nextCache, [location.id]: nextWeather });
      })
      .catch((reason) => {
        if (reason.name !== "AbortError") setError("Weather data is temporarily unavailable.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [location]);

  useEffect(() => {
    const controller = new AbortController();
    getWeatherAlerts(location, controller.signal)
      .then(setAlerts)
      .catch((reason) => {
        if (reason.name !== "AbortError") setAlerts([]);
      });
    return () => controller.abort();
  }, [location]);

  useEffect(() => {
    if (!query.trim()) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchLocations(query.trim(), controller.signal)
        .then(setSuggestions)
        .catch((reason) => {
          if (reason.name !== "AbortError") setSuggestions([]);
        })
        .finally(() => setSearching(false));
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const environment = useMemo(
    () => (weather && now ? getEnvironmentalState(weather, now) : null),
    [weather, now],
  );

  const selectLocation = useCallback((next: LocationData, closePanel = true) => {
    setLoading(true);
    setError(null);
    setLocation(next);
    const history = readJson<LocationData[]>(HISTORY_KEY, []);
    const nextHistory = [next, ...history.filter((item) => item.id !== next.id)].slice(0, 8);
    if (!saveSearchHistory(nextHistory)) {
      setSettingsMessage("Could not save search history in this browser.");
    }
    if (closePanel) setActivePanel(null);
    setQuery("");
  }, [saveSearchHistory, setActivePanel, setQuery, setSettingsMessage]);

  const detectLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported in this browser.");
      setLocationNotice(false);
      return Promise.resolve();
    }
    setLocating(true);
    return new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async ({ coords }) => {
        try {
          const controller = new AbortController();
          const detected = await reverseGeocode(coords.latitude, coords.longitude, controller.signal);
          selectLocation(detected, false);
        } catch {
          selectLocation({
            id: `${coords.latitude.toFixed(4)},${coords.longitude.toFixed(4)}`,
            name: "Current location",
            latitude: coords.latitude,
            longitude: coords.longitude,
          }, false);
        } finally {
          setLocating(false);
          setLocationNotice(false);
          resolve();
        }
        },
        () => {
          setLocating(false);
          setLocationNotice(false);
          setError("Location access was not granted. Search manually or continue with London.");
          resolve();
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
      );
    });
  }, [selectLocation]);

  useEffect(() => {
    let active = true;
    if (!navigator.permissions?.query) return;
    navigator.permissions
      .query({ name: "geolocation" })
      .then((permission) => {
        if (active && permission.state === "granted") void detectLocation();
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [detectLocation]);

  function toggleFavourite() {
    const isSaved = favourites.some((item) => item.id === location.id);
    const next = isSaved
      ? favourites.filter((item) => item.id !== location.id)
      : [...favourites, location];
    if (!saveFavourites(next)) {
      setSettingsMessage("Could not update saved locations.");
      return;
    }
    setSettingsMessage(isSaved ? "Location removed from favorites." : "Location added to favorites.");
  }

  function removeFavorite(favorite: LocationData) {
    if (!saveFavourites(favourites.filter((item) => item.id !== favorite.id))) {
      setSettingsMessage("Could not update saved locations.");
      return;
    }
    setSettingsMessage(`${favorite.name} removed from favorites.`);
  }

  function updateSettings(next: Partial<AtmosSettings>) {
    if (!saveSettings({ ...settings, ...next })) {
      setSettingsMessage("Could not save preferences in this browser.");
      return;
    }
    setSettingsMessage("Preference saved.");
  }

  function resetPreferences() {
    if (!window.confirm("Reset ATMOS preferences to their defaults? Saved locations will be kept.")) {
      return;
    }
    if (!saveSettings(DEFAULT_SETTINGS)) {
      setSettingsMessage("Could not reset preferences in this browser.");
      return;
    }
    setSettingsMessage("Preferences reset. Saved locations were kept.");
  }

  function clearLocalData() {
    if (!window.confirm("Clear ATMOS preferences, favorites, recent searches, and cached weather from this browser?")) {
      return;
    }
    try {
      for (const key of [SETTINGS_KEY, FAVORITES_KEY, HISTORY_KEY, WEATHER_CACHE_KEY]) {
        window.localStorage.removeItem(key);
        window.dispatchEvent(new CustomEvent("atmos:storage", { detail: key }));
      }
      setLocation(DEFAULT_LOCATION);
      setWeather(null);
      setAlerts([]);
      setError(null);
      setLoading(true);
      setSettingsMessage("Local ATMOS data cleared.");
    } catch {
      setSettingsMessage("Could not clear local ATMOS data in this browser.");
    }
  }

  async function copyText(text: string) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const input = document.createElement("textarea");
    input.value = text;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.select();
    const copied = document.execCommand("copy");
    input.remove();
    if (!copied) throw new Error("Clipboard access is unavailable.");
  }

  async function shareAtmos() {
    setShareMessage("");
    const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    let shareUrl: string;
    try {
      shareUrl = new URL("/", configuredUrl || window.location.origin).toString();
    } catch {
      setShareMessage("Set NEXT_PUBLIC_SITE_URL to a valid public URL before sharing.");
      return;
    }
    const localPreview =
      !configuredUrl &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1");
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "ATMOS — Weather, beautifully understood",
          text: "A more considered way to understand the weather around you.",
          url: shareUrl,
        });
        setShareMessage(
          localPreview
            ? "Share sheet opened for a local preview; it is not publicly accessible."
            : "ATMOS share sheet opened.",
        );
        return;
      } catch (reason) {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
      }
    }
    try {
      await copyText(shareUrl);
      setShareMessage(
        localPreview
          ? "Local preview URL copied. Deploy ATMOS to share it publicly."
          : "ATMOS link copied to your clipboard.",
      );
    } catch {
      setShareMessage(`Could not copy the link. You can share: ${shareUrl}`);
    }
  }

  const temperature = convertTemperature(weather?.current.temperature ?? null, units);
  const feelsLike = convertTemperature(weather?.current.apparentTemperature ?? null, units);
  const condition = weatherLabel(weather?.current.weatherCode ?? null);
  const nextHours = weather?.hourly.slice(0, 12) ?? [];
  const localTimezone = weather?.timezone ?? location.timezone ?? "UTC";
  const currentIsFavorite = favourites.some((item) => item.id === location.id);
  const cachedWeather = readJson<Record<string, WeatherData>>(WEATHER_CACHE_KEY, {});

  return (
    <main
      className={`atmos-shell environment-${environment?.key ?? "afternoon-clear"}`}
      data-theme={theme}
      data-weather-ready={weather !== null}
    >
      <nav className="side-nav" aria-label="Primary navigation">
        <button className="brand-mark" aria-label="ATMOS home" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <AtmosLogo className="brand-logo" />
        </button>
        <div className="nav-actions">
          <button className="nav-button active" aria-label="Weather overview" title="Weather overview" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <CloudSun size={20} />
          </button>
          <button className="nav-button" aria-label="Search locations" title="Search locations" onClick={() => setActivePanel("search")}>
            <Search size={20} />
          </button>
          <button className="nav-button" aria-label="Saved locations" title="Saved locations" onClick={() => setActivePanel("favorites")}>
            <MapPin size={20} />
          </button>
        </div>
      </nav>

      <section className="workspace">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Open location search" onClick={() => setActivePanel("search")}>
            <Menu size={20} />
          </button>
          <button className="mobile-brand" aria-label="ATMOS home" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <AtmosLogo />
            <span>ATMOS</span>
          </button>
          <button className="location-button" onClick={() => setActivePanel("search")}>
            <MapPin size={16} />
            <span>
              <strong>{location.name}</strong>
              <small>{location.region ? `${location.region}, ${location.country ?? ""}` : location.country}</small>
            </span>
            <ChevronDown size={15} />
          </button>
          <div className="topbar-actions">
            <span className="local-clock" aria-label={`Local time in ${location.name}`}>
              {now ? formatClock(now, localTimezone, timeFormat) : "—"}
            </span>
            <span className="live-status"><i /> Live</span>
            <button className="icon-button" aria-label="Refresh weather" onClick={() => {
              setLoading(true);
              setError(null);
              setLocation({ ...location });
            }} title="Refresh weather" type="button">
              <RefreshCw size={17} />
            </button>
            <button
              className={`icon-button favorites-header-button${currentIsFavorite ? " is-saved" : ""}`}
              aria-label="Favorites"
              aria-haspopup="dialog"
              aria-expanded={favoritesOpen}
              aria-pressed={currentIsFavorite}
              title={currentIsFavorite ? "Favorites (current location saved)" : "Favorites"}
              onClick={() => setActivePanel("favorites")}
              type="button"
            >
              <Heart
                size={17}
                fill={currentIsFavorite ? "currentColor" : "none"}
              />
            </button>
            <button className="icon-button" aria-label="Settings" title="Settings" onClick={() => setActivePanel("settings")} type="button">
              <Settings size={17} />
            </button>
          </div>
        </header>

        {locationNotice && (
          <aside className="location-notice" role="status">
            <div className="notice-icon"><LocateFixed size={19} /></div>
            <div>
              <strong>Use your precise local weather</strong>
              <p>ATMOS asks for location only when you choose to share it.</p>
            </div>
            <button className="text-button" onClick={detectLocation} disabled={locating}>
              {locating ? "Locating…" : "Use location"}
            </button>
            <button className="icon-button notice-close" aria-label="Dismiss" onClick={() => setLocationNotice(false)}>
              <X size={16} />
            </button>
          </aside>
        )}

        {offline && (
          <div className="offline-banner" role="status">
            <span>Offline. ATMOS is showing the last available observations.</span>
            <button onClick={() => window.location.reload()}>Reconnect</button>
          </div>
        )}

        {alerts.length > 0 && (
          <aside className="alerts-banner" aria-label="Official weather alerts">
            <AlertTriangle size={20} />
            <div>
              <span className="eyebrow">Official weather alert</span>
              {alerts.slice(0, 2).map((alert) => (
                <p key={alert.id}>
                  <strong>{alert.title}</strong>
                  <small>{alert.severity} · {alert.source}</small>
                </p>
              ))}
            </div>
          </aside>
        )}

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button onClick={() => setLocation({ ...location })}>Try again</button>
          </div>
        )}

        {loading ? (
          <div className="loading-grid" aria-label="Loading weather">
            {[1, 2, 3, 4].map((item) => <div className="skeleton" key={item} />)}
          </div>
        ) : weather ? (
          <div className="bento-grid">
            <section className="card hero-card">
              <div className="hero-top">
                <div>
                  <p className="eyebrow">{environment?.label}</p>
                  <h1>{temperature}</h1>
                  <div className="condition-row">
                    <span>{condition}</span>
                    <span>Feels like {feelsLike}</span>
                  </div>
                </div>
                <div className={`weather-visual weather-${environment?.weatherFamily ?? "clear"}`} aria-hidden="true">
                  <div className="sun-disc" />
                  <div className="cloud cloud-a" />
                  <div className="cloud cloud-b" />
                  <div className="horizon" />
                </div>
              </div>
              <div className="hero-footer">
                <div>
                  <span>High</span>
                  <strong>{convertTemperature(weather.today.temperatureMax, units)}</strong>
                </div>
                <div>
                  <span>Low</span>
                  <strong>{convertTemperature(weather.today.temperatureMin, units)}</strong>
                </div>
                <div>
                  <span>Updated</span>
                  <strong>{formatLocalTime(weather.current.time, timeFormat)}</strong>
                </div>
              </div>
            </section>

            <section className="card insight-card">
              <p className="eyebrow">Atmospheric insight</p>
              <h2>
                {weather.current.precipitation && weather.current.precipitation > 0
                  ? "Rain is present now"
                  : weather.current.windSpeed && weather.current.windSpeed > 28
                    ? "Wind is the defining condition"
                    : "Conditions are settled"}
              </h2>
              <p>
                {condition} in {location.name}. Temperature is {temperature}, with a feels-like value of {feelsLike}.
              </p>
              <span className="source-label">Based on current observations</span>
            </section>

            <section className="card hourly-card">
              <div className="card-header">
                <div>
                  <p className="eyebrow">Next hours</p>
                  <h2>Temperature</h2>
                </div>
                <span>{weather.timezoneAbbreviation || weather.timezone}</span>
              </div>
              <div className="hourly-strip">
                {nextHours.map((hour, index) => (
                  <div className="hour-item" key={hour.time}>
                    <span>{index === 0 ? "Now" : formatLocalTime(hour.time, timeFormat)}</span>
                    <CloudSun size={19} />
                    <strong>{convertTemperature(hour.temperature, units)}</strong>
                    <small>{hour.precipitationProbability ?? 0}%</small>
                  </div>
                ))}
              </div>
            </section>

            <section className="card measurements-card">
              <div className="card-header">
                <p className="eyebrow">Atmosphere</p>
              </div>
              <div className="measurement-grid">
                <div><Droplets size={18} /><span>Humidity</span><strong>{weather.current.humidity ?? "—"}{weather.current.humidity === null ? "" : "%"}</strong></div>
                <div><Wind size={18} /><span>Wind</span><strong>{convertWind(weather.current.windSpeed, windUnits)}</strong></div>
                <div><ThermometerSun size={18} /><span>Pressure</span><strong>{weather.current.pressure ?? "—"}{weather.current.pressure === null ? "" : " hPa"}</strong></div>
                <div><Sun size={18} /><span>Precipitation</span><strong>{weather.current.precipitation ?? "—"}{weather.current.precipitation === null ? "" : " mm"}</strong></div>
              </div>
            </section>

            <section className="card forecast-card">
              <div className="card-header">
                <div>
                  <p className="eyebrow">Seven-day forecast</p>
                  <h2>Daily outlook</h2>
                </div>
              </div>
              <div className="forecast-list">
                {weather.daily.map((day, index) => (
                  <div className="forecast-row" key={day.date}>
                    <strong>{index === 0 ? "Today" : formatDate(day.date)}</strong>
                    <CloudSun size={19} />
                    <span>{weatherLabel(day.weatherCode)}</span>
                    <small>{day.precipitationProbability ?? 0}%</small>
                    <div className="range">
                      <b>{convertTemperature(day.temperatureMax, units)}</b>
                      <i /><span>{convertTemperature(day.temperatureMin, units)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="card sun-card">
              <div className="card-header"><p className="eyebrow">Solar cycle</p></div>
              <div className="sun-cycle">
                <div><Sunrise size={21} /><span>Sunrise</span><strong>{formatLocalTime(weather.today.sunrise, timeFormat)}</strong></div>
                <div className="sun-line"><i /></div>
                <div><Sunset size={21} /><span>Sunset</span><strong>{formatLocalTime(weather.today.sunset, timeFormat)}</strong></div>
              </div>
            </section>

            {weather.airQuality && (
              <section className="card air-card">
                <p className="eyebrow">Air quality</p>
                <h2>{weather.airQuality.aqi === null ? "No index" : weather.airQuality.aqi <= 20 ? "Good" : weather.airQuality.aqi <= 40 ? "Fair" : "Elevated"}</h2>
                <div className="air-values">
                  <span>PM2.5 <strong>{weather.airQuality.pm25?.toFixed(1) ?? "—"} µg/m³</strong></span>
                  <span>PM10 <strong>{weather.airQuality.pm10?.toFixed(1) ?? "—"} µg/m³</strong></span>
                </div>
              </section>
            )}
          </div>
        ) : null}
      </section>

      {searchOpen && (
        <div
          className="overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Search locations"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setActivePanel(null);
          }}
        >
          <div className="search-panel" ref={dialogRef} tabIndex={-1}>
            <div className="panel-header">
              <div>
                <p className="eyebrow">Location</p>
                <h2>Find a place</h2>
              </div>
              <button className="icon-button" aria-label="Close search" onClick={() => setActivePanel(null)}><X size={18} /></button>
            </div>
            <label className="search-field">
              <Search size={18} />
              <input autoFocus value={query} onChange={(event) => {
                setQuery(event.target.value);
                if (event.target.value.trim()) setSearching(true);
                else {
                  setSuggestions([]);
                  setSearching(false);
                }
              }} placeholder="Search city or region" />
            </label>
            {query && <p className="search-feedback">{searching ? "Searching…" : `${suggestions.length} results`}</p>}
            <div className="suggestion-list">
              {suggestions.map((suggestion) => (
                <button key={suggestion.id} onClick={() => selectLocation(suggestion)}>
                  <MapPin size={17} />
                  <span><strong>{suggestion.name}</strong><small>{suggestion.region ? `${suggestion.region}, ` : ""}{suggestion.country}</small></span>
                </button>
              ))}
              {!query && (
                <>
                  <p className="eyebrow">Saved locations</p>
                  {favourites.length ? favourites.map((item) => (
                    <button key={item.id} onClick={() => selectLocation(item)}>
                      <MapPin size={17} /><span><strong>{item.name}</strong><small>{item.country}</small></span>
                    </button>
                  )) : <p className="empty-copy">No saved locations yet.</p>}
                  {searchHistory.length > 0 && (
                    <>
                      <p className="eyebrow">Recent locations</p>
                      {searchHistory.map((item) => (
                        <button key={`history-${item.id}`} onClick={() => selectLocation(item)}>
                          <MapPin size={17} /><span><strong>{item.name}</strong><small>{item.country}</small></span>
                        </button>
                      ))}
                    </>
                  )}
                </>
              )}
            </div>
            {location && (
              <button className="panel-location-action" onClick={toggleFavourite}>
                {currentIsFavorite ? "Remove current location" : "Save current location"}
              </button>
            )}
          </div>
        </div>
      )}

      {favoritesOpen && (
        <FavoritesPanel
          dialogRef={dialogRef}
          favorites={favourites}
          currentLocation={location}
          currentWeather={weather}
          weatherByLocation={cachedWeather}
          units={units}
          statusMessage={settingsMessage}
          onClose={() => setActivePanel(null)}
          onFindLocation={() => setActivePanel("search")}
          onSelectLocation={selectLocation}
          onRemoveFavorite={removeFavorite}
          onToggleCurrentLocation={toggleFavourite}
        />
      )}

      {settingsOpen && (
        <SettingsPanel
          dialogRef={dialogRef}
          settings={settings}
          favorites={favourites}
          currentLocation={location}
          timezone={localTimezone}
          localTime={now ? formatClock(now, localTimezone, timeFormat) : "—"}
          environmentLabel={environment?.label ?? "Automatic atmosphere"}
          locating={locating}
          statusMessage={settingsMessage}
          shareMessage={shareMessage}
          onClose={() => setActivePanel(null)}
          onUpdateSettings={updateSettings}
          onReset={resetPreferences}
          onDetectLocation={() => { void detectLocation(); }}
          onOpenFavorites={() => setActivePanel("favorites")}
          onRemoveFavorite={removeFavorite}
          onSelectFavorite={selectLocation}
          onClearLocalData={clearLocalData}
          onShare={() => { void shareAtmos(); }}
        />
      )}
    </main>
  );
}
