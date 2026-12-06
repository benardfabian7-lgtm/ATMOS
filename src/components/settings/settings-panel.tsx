import { useEffect, useState } from "react";
import { Heart, LockKeyhole, Share2, ShieldCheck, Trash2, X } from "lucide-react";
import type { RefObject } from "react";
import { AtmosBrand } from "@/components/brand/atmos-brand";
import { SettingChoiceGroup } from "@/components/settings/setting-choice-group";
import type { AtmosSettings } from "@/lib/storage";
import type { LocationData, ThemePreference, TimeFormat } from "@/types/weather";

const SECTIONS = [
  ["settings-appearance", "Appearance"],
  ["settings-units", "Units"],
  ["settings-location", "Location & Time"],
  ["settings-personalization", "Personalization"],
  ["settings-accessibility", "Accessibility"],
  ["settings-privacy", "Privacy"],
  ["settings-about", "About"],
] as const;

interface SettingsPanelProps {
  dialogRef: RefObject<HTMLDivElement | null>;
  settings: AtmosSettings;
  favorites: LocationData[];
  currentLocation: LocationData;
  timezone: string;
  localTime: string;
  environmentLabel: string;
  locating: boolean;
  statusMessage: string;
  shareMessage: string;
  onClose: () => void;
  onUpdateSettings: (next: Partial<AtmosSettings>) => void;
  onReset: () => void;
  onDetectLocation: () => void;
  onOpenFavorites: () => void;
  onRemoveFavorite: (location: LocationData) => void;
  onSelectFavorite: (location: LocationData) => void;
  onClearLocalData: () => void;
  onShare: () => void;
}

function SectionHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="settings-section-heading">
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

export function SettingsPanel({
  dialogRef,
  settings,
  favorites,
  currentLocation,
  timezone,
  localTime,
  environmentLabel,
  locating,
  statusMessage,
  shareMessage,
  onClose,
  onUpdateSettings,
  onReset,
  onDetectLocation,
  onOpenFavorites,
  onRemoveFavorite,
  onSelectFavorite,
  onClearLocalData,
  onShare,
}: SettingsPanelProps) {
  const [activeSection, setActiveSection] = useState<string>(SECTIONS[0][0]);

  useEffect(() => {
    const content = document.querySelector(".settings-content");
    if (!content || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((first, second) => first.boundingClientRect.top - second.boundingClientRect.top)[0];
        if (visible) setActiveSection(visible.target.id);
      },
      { root: content, rootMargin: "-8% 0px -72% 0px" },
    );
    SECTIONS.forEach(([id]) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);

  function navigateToSection(id: string) {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({
      behavior: settings.reducedMotion === "reduced" ? "auto" : "smooth",
      block: "start",
    });
  }

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="settings-panel" ref={dialogRef} tabIndex={-1}>
        <div className="panel-header settings-header">
          <div>
            <p className="eyebrow">ATMOS control center</p>
            <h2 id="settings-title">Settings</h2>
          </div>
          <button className="icon-button" aria-label="Close settings" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>
        <nav className="settings-section-nav" aria-label="Settings sections">
          {SECTIONS.map(([id, label]) => (
            <button
              aria-current={activeSection === id ? "location" : undefined}
              key={id}
              onClick={() => navigateToSection(id)}
              type="button"
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="settings-content">
          <section className="settings-section" id="settings-appearance">
            <SectionHeading
              title="Appearance"
              description="Shape the atmosphere, or let your local day guide it."
            />
            <SettingChoiceGroup<ThemePreference>
              legend="Interface theme"
              value={settings.theme}
              optionsClassName="theme-options"
              options={[
                { value: "auto", label: "Automatic", content: <><span className="theme-swatch auto" aria-hidden="true" /><span>Automatic</span></> },
                { value: "light", label: "Light", content: <><span className="theme-swatch light" aria-hidden="true" /><span>Light</span></> },
                { value: "dark", label: "Dark", content: <><span className="theme-swatch dark" aria-hidden="true" /><span>Dark</span></> },
              ]}
              onChange={(value) => onUpdateSettings({ theme: value })}
            />
            <p className="settings-preview">
              {settings.theme === "auto"
                ? `Following ${environmentLabel.toLowerCase()}`
                : `${settings.theme === "dark" ? "Dark" : "Light"} appearance is fixed`}
            </p>
          </section>

          <section className="settings-section" id="settings-units">
            <SectionHeading
              title="Weather Units"
              description="Choose the measurements that feel natural to you."
            />
            <SettingChoiceGroup
              legend="Temperature"
              value={settings.units}
              options={[
                { value: "metric", label: "Celsius · °C" },
                { value: "imperial", label: "Fahrenheit · °F" },
              ]}
              onChange={(value) => onUpdateSettings({ units: value })}
            />
            <SettingChoiceGroup
              legend="Wind speed"
              value={settings.windUnits}
              options={[
                { value: "kmh", label: "Kilometres per hour · km/h" },
                { value: "ms", label: "Metres per second · m/s" },
                { value: "mph", label: "Miles per hour · mph" },
              ]}
              onChange={(value) => onUpdateSettings({ windUnits: value })}
            />
          </section>

          <section className="settings-section" id="settings-location">
            <SectionHeading
              title="Location & Time"
              description="Weather, solar hours, and the clock use the selected place."
            />
            <SettingChoiceGroup<TimeFormat>
              legend="Clock format"
              value={settings.timeFormat}
              options={[
                { value: "12", label: "12-hour time" },
                { value: "24", label: "24-hour time" },
              ]}
              onChange={(value) => onUpdateSettings({ timeFormat: value })}
            />
            <div className="settings-location-card">
              <div>
                <span className="settings-meta-label">Selected location</span>
                <strong>{currentLocation.name}</strong>
                <small>{timezone}</small>
              </div>
              <span className="settings-location-time">{localTime}</span>
            </div>
            <button
              className="settings-action-button"
              disabled={locating}
              onClick={onDetectLocation}
              type="button"
            >
              {locating ? "Finding your location…" : "Use my current location"}
            </button>
          </section>

          <section className="settings-section" id="settings-personalization">
            <SectionHeading
              title="Personalization"
              description="Keep the places you return to close at hand."
            />
            <button className="settings-manage-favorites" onClick={onOpenFavorites} type="button">
              <span className="settings-manage-icon"><Heart size={17} /></span>
              <span>
                <strong>Manage favorite locations</strong>
                <small>{favorites.length} {favorites.length === 1 ? "saved place" : "saved places"}</small>
              </span>
              <span aria-hidden="true">→</span>
            </button>
            {favorites.length > 0 && (
              <div className="settings-favorites-list">
                {favorites.map((favorite) => (
                  <div className="settings-favorite-row" key={favorite.id}>
                    <button
                      className="settings-favorite-select"
                      aria-current={favorite.id === currentLocation.id ? "true" : undefined}
                      onClick={() => onSelectFavorite(favorite)}
                      type="button"
                    >
                      <span>
                        <strong>{favorite.name}</strong>
                        <small>
                          {favorite.region ? `${favorite.region}, ` : ""}
                          {favorite.country ?? "Saved location"}
                        </small>
                      </span>
                      {favorite.id === currentLocation.id && <small className="settings-current-label">Current</small>}
                    </button>
                    <button
                      className="settings-remove-favorite"
                      aria-label={`Remove ${favorite.name} from favorites`}
                      onClick={() => onRemoveFavorite(favorite)}
                      type="button"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="settings-section" id="settings-accessibility">
            <SectionHeading
              title="Accessibility"
              description="Reduce movement while keeping every forecast and control available."
            />
            <SettingChoiceGroup
              legend="Motion"
              value={settings.reducedMotion}
              options={[
                { value: "system", label: "Use system motion preference" },
                { value: "reduced", label: "Reduce motion" },
              ]}
              onChange={(value) => onUpdateSettings({ reducedMotion: value })}
            />
          </section>

          <section className="settings-section" id="settings-privacy">
            <SectionHeading
              title="Privacy"
              description="Your preferences stay in this browser; no ATMOS account is required."
            />
            <div className="settings-information-card">
              <ShieldCheck size={18} aria-hidden="true" />
              <p>
                Weather and air-quality requests send the selected coordinates to Open-Meteo.
                Recognized U.S. locations are checked through the National Weather Service.
                Location is used after your request or previously granted permission; reverse
                lookups use Nominatim. Favorites, preferences, recent searches, and cached
                weather are stored locally.
              </p>
            </div>
            <button className="settings-action-button settings-clear-data" onClick={onClearLocalData} type="button">
              <Trash2 size={16} />
              Clear local ATMOS data
            </button>
          </section>

          <section className="settings-section settings-about" id="settings-about">
            <SectionHeading
              title="About ATMOS"
              description="A more considered way to understand the weather around you."
            />
            <div className="settings-about-card">
              <AtmosBrand />
              <span className="settings-version">VERSION 5.0</span>
              <p>
                Location-aware weather intelligence, shaped by your local time and conditions.
              </p>
              <div className="settings-about-privacy">
                <LockKeyhole size={14} />
                <span>Private by design. Your saved settings remain on this device.</span>
              </div>
              <button className="settings-share-button" onClick={onShare} type="button">
                <Share2 size={16} />
                Share ATMOS
              </button>
              {shareMessage && <p className="settings-share-status" role="status">{shareMessage}</p>}
            </div>
          </section>
        </div>

        <div className="settings-footer">
          <p className="settings-message" role="status" aria-live="polite">{statusMessage}</p>
          <button className="reset-button" onClick={onReset} type="button">
            Reset preferences to defaults
          </button>
        </div>
      </div>
    </div>
  );
}
