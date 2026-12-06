import { Heart, MapPin, Search, X } from "lucide-react";
import type { RefObject } from "react";
import type { LocationData, Units, WeatherData } from "@/types/weather";
import { convertTemperature, weatherLabel } from "@/lib/weather-format";

interface FavoritesPanelProps {
  dialogRef: RefObject<HTMLDivElement | null>;
  favorites: LocationData[];
  currentLocation: LocationData;
  currentWeather: WeatherData | null;
  weatherByLocation: Record<string, WeatherData>;
  units: Units;
  statusMessage: string;
  onClose: () => void;
  onFindLocation: () => void;
  onSelectLocation: (location: LocationData) => void;
  onRemoveFavorite: (location: LocationData) => void;
  onToggleCurrentLocation: () => void;
}

function LocationSummary({
  weather,
  units,
}: {
  weather: WeatherData | null;
  units: Units;
}) {
  if (!weather) {
    return <p className="favorite-weather-empty">Weather loads when you select this place.</p>;
  }

  return (
    <p className="favorite-weather-summary">
      <strong>{convertTemperature(weather.current.temperature, units)}</strong>
      <span>{weatherLabel(weather.current.weatherCode)}</span>
      <small>Cached observation</small>
    </p>
  );
}

export function FavoritesPanel({
  dialogRef,
  favorites,
  currentLocation,
  currentWeather,
  weatherByLocation,
  units,
  statusMessage,
  onClose,
  onFindLocation,
  onSelectLocation,
  onRemoveFavorite,
  onToggleCurrentLocation,
}: FavoritesPanelProps) {
  const isCurrentFavorite = favorites.some((item) => item.id === currentLocation.id);
  const otherFavorites = favorites.filter((item) => item.id !== currentLocation.id);

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="favorites-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="favorites-panel" ref={dialogRef} tabIndex={-1}>
        <div className="panel-header favorites-header">
          <div>
            <p className="eyebrow">Your places</p>
            <h2 id="favorites-title">Favorites</h2>
            <p className="panel-description">
              A personal collection of the places you care about.
            </p>
          </div>
          <button className="icon-button" aria-label="Close favorites" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>

        <div className="favorites-content">
          <section className="current-place-card" aria-label="Current location">
            <div className="favorite-place-heading">
              <span className="eyebrow">Currently viewing</span>
              <MapPin size={16} aria-hidden="true" />
            </div>
            <h3>{currentLocation.name}</h3>
            <p className="favorite-place-region">
              {currentLocation.region ? `${currentLocation.region}, ` : ""}
              {currentLocation.country ?? "Selected location"}
            </p>
            <LocationSummary weather={currentWeather} units={units} />
            <button
              className={`favorite-current-action${isCurrentFavorite ? " is-saved" : ""}`}
              aria-pressed={isCurrentFavorite}
              onClick={onToggleCurrentLocation}
              type="button"
            >
              <Heart size={16} fill={isCurrentFavorite ? "currentColor" : "none"} />
              {isCurrentFavorite ? "Remove from favorites" : "Add current location"}
            </button>
          </section>

          <section className="saved-places-section" aria-labelledby="saved-places-title">
            <div className="saved-places-heading">
              <div>
                <h3 id="saved-places-title">Saved places</h3>
                <p>{favorites.length} {favorites.length === 1 ? "place" : "places"} saved</p>
              </div>
            </div>
            {otherFavorites.length > 0 ? (
              <div className="favorites-list">
                {otherFavorites.map((favorite) => {
                  return (
                    <article className="favorite-place" key={favorite.id}>
                      <button
                        className="favorite-place-select"
                        onClick={() => onSelectLocation(favorite)}
                        type="button"
                      >
                        <span className="favorite-place-main">
                          <span className="favorite-place-name">{favorite.name}</span>
                          <span className="favorite-place-region">
                            {favorite.region ? `${favorite.region}, ` : ""}
                            {favorite.country ?? "Saved location"}
                          </span>
                        </span>
                        <LocationSummary
                          weather={weatherByLocation[favorite.id] ?? null}
                          units={units}
                        />
                      </button>
                      <button
                        className="favorite-place-remove"
                        aria-label={`Remove ${favorite.name} from favorites`}
                        onClick={() => onRemoveFavorite(favorite)}
                        type="button"
                      >
                        <X size={17} />
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="favorites-empty">
                <span className="favorites-empty-mark"><Heart size={20} /></span>
                <p>{favorites.length ? "Your current place is saved." : "Your favorites will live here."}</p>
                <small>
                  {favorites.length
                    ? "Save another city to keep an eye on more places."
                    : "Save a city to return to its local forecast in one tap."}
                </small>
              </div>
            )}
          </section>
        </div>

        <div className="favorites-footer">
          <p className="favorites-status" role="status" aria-live="polite">{statusMessage}</p>
          <button className="favorites-search-action" onClick={onFindLocation} type="button">
            <Search size={16} />
            Find a location
          </button>
        </div>
      </div>
    </div>
  );
}
