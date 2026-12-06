import type { LocationData, WeatherData } from "@/types/weather";

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";

interface ForecastResponse {
  timezone?: string;
  timezone_abbreviation?: string;
  utc_offset_seconds?: number;
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    precipitation?: number;
    weather_code?: number;
    surface_pressure?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: Array<number | null>;
    precipitation_probability?: Array<number | null>;
    weather_code?: Array<number | null>;
  };
  daily?: {
    time?: string[];
    temperature_2m_max?: Array<number | null>;
    temperature_2m_min?: Array<number | null>;
    precipitation_probability_max?: Array<number | null>;
    weather_code?: Array<number | null>;
    sunrise?: Array<string | null>;
    sunset?: Array<string | null>;
  };
}

interface AirQualityResponse {
  current?: {
    pm10?: number;
    pm2_5?: number;
    european_aqi?: number;
  };
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw new Error(`Weather service returned ${response.status}`);
  return response.json() as Promise<T>;
}

export async function getWeather(location: LocationData, signal: AbortSignal): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m",
    hourly: "temperature_2m,precipitation_probability,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset",
    timezone: "auto",
    forecast_days: "7",
  });

  const [forecast, airQuality] = await Promise.all([
    fetchJson<ForecastResponse>(`${FORECAST_URL}?${params}`, signal),
    fetchJson<AirQualityResponse>(
      `${AIR_QUALITY_URL}?latitude=${location.latitude}&longitude=${location.longitude}&current=pm10,pm2_5,european_aqi&timezone=auto`,
      signal,
    ).catch(() => null),
  ]);

  const c = forecast.current ?? {};
  const h = forecast.hourly ?? {};
  const d = forecast.daily ?? {};
  const a = airQuality?.current ?? null;

  return {
    location,
    timezone: forecast.timezone ?? location.timezone ?? "UTC",
    timezoneAbbreviation: forecast.timezone_abbreviation ?? "",
    utcOffsetSeconds: forecast.utc_offset_seconds ?? 0,
    current: {
      time: c.time ?? null,
      temperature: c.temperature_2m ?? null,
      apparentTemperature: c.apparent_temperature ?? null,
      humidity: c.relative_humidity_2m ?? null,
      windSpeed: c.wind_speed_10m ?? null,
      windDirection: c.wind_direction_10m ?? null,
      precipitation: c.precipitation ?? null,
      weatherCode: c.weather_code ?? null,
      pressure: c.surface_pressure ?? null,
      visibility: null,
    },
    today: {
      temperatureMax: d.temperature_2m_max?.[0] ?? null,
      temperatureMin: d.temperature_2m_min?.[0] ?? null,
      sunrise: d.sunrise?.[0] ?? null,
      sunset: d.sunset?.[0] ?? null,
    },
    hourly: (h.time ?? []).slice(0, 24).map((time: string, index: number) => ({
      time,
      temperature: h.temperature_2m?.[index] ?? null,
      precipitationProbability: h.precipitation_probability?.[index] ?? null,
      weatherCode: h.weather_code?.[index] ?? null,
    })),
    daily: (d.time ?? []).map((date: string, index: number) => ({
      date,
      weatherCode: d.weather_code?.[index] ?? null,
      temperatureMax: d.temperature_2m_max?.[index] ?? null,
      temperatureMin: d.temperature_2m_min?.[index] ?? null,
      precipitationProbability: d.precipitation_probability_max?.[index] ?? null,
      sunrise: d.sunrise?.[index] ?? null,
      sunset: d.sunset?.[index] ?? null,
    })),
    airQuality: a
      ? { aqi: a.european_aqi ?? null, pm25: a.pm2_5 ?? null, pm10: a.pm10 ?? null }
      : null,
    fetchedAt: new Date().toISOString(),
  };
}
