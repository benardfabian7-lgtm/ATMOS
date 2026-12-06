export type Units = "metric" | "imperial";
export type TimeFormat = "12" | "24";
export type WindUnits = "kmh" | "ms" | "mph";
export type ThemePreference = "auto" | "light" | "dark";

export interface WeatherAlert {
  id: string;
  title: string;
  severity: "Minor" | "Moderate" | "Severe" | "Extreme" | "Unknown";
  certainty?: string;
  urgency?: string;
  description?: string;
  issuedBy?: string;
  effective?: string | null;
  expires?: string | null;
  source: "National Weather Service";
}

export interface LocationData {
  id: string;
  name: string;
  region?: string;
  country?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface WeatherData {
  location: LocationData;
  timezone: string;
  timezoneAbbreviation: string;
  utcOffsetSeconds: number;
  current: {
    time: string | null;
    temperature: number | null;
    apparentTemperature: number | null;
    humidity: number | null;
    windSpeed: number | null;
    windDirection: number | null;
    precipitation: number | null;
    weatherCode: number | null;
    pressure: number | null;
    visibility: number | null;
  };
  today: {
    temperatureMax: number | null;
    temperatureMin: number | null;
    sunrise: string | null;
    sunset: string | null;
  };
  hourly: Array<{
    time: string;
    temperature: number | null;
    precipitationProbability: number | null;
    weatherCode: number | null;
  }>;
  daily: Array<{
    date: string;
    weatherCode: number | null;
    temperatureMax: number | null;
    temperatureMin: number | null;
    precipitationProbability: number | null;
    sunrise: string | null;
    sunset: string | null;
  }>;
  airQuality: {
    aqi: number | null;
    pm25: number | null;
    pm10: number | null;
  } | null;
  fetchedAt: string;
}
