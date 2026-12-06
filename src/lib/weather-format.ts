import type { Units, WindUnits } from "@/types/weather";

export function convertTemperature(value: number | null, units: Units) {
  if (value === null) return "—";
  const converted = units === "imperial" ? (value * 9) / 5 + 32 : value;
  return `${Math.round(converted)}°${units === "imperial" ? "F" : "C"}`;
}

export function convertWind(value: number | null, units: WindUnits) {
  if (value === null) return "—";
  if (units === "ms") return `${(value / 3.6).toFixed(1)} m/s`;
  if (units === "mph") return `${Math.round(value * 0.621371)} mph`;
  return `${Math.round(value)} km/h`;
}

export function weatherLabel(code: number | null) {
  if (code === null) return "No data";
  if (code === 0) return "Clear sky";
  if (code <= 2) return "Mostly clear";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code >= 95) return "Thunderstorm";
  return "Mixed conditions";
}
