import type { WeatherData } from "@/types/weather";

export type TimePhase = "morning" | "afternoon" | "evening" | "night";
export type WeatherFamily = "clear" | "cloud" | "rain" | "storm" | "snow" | "fog";

export interface EnvironmentalState {
  timePhase: TimePhase;
  weatherFamily: WeatherFamily;
  key: string;
  label: string;
}

function getLocalMinute(instant: Date, timezone: string): number {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(instant);
    const hour = Number(parts.find((part) => part.type === "hour")?.value);
    const minute = Number(parts.find((part) => part.type === "minute")?.value);
    if (Number.isFinite(hour) && Number.isFinite(minute)) return hour * 60 + minute;
  } catch {
    return instant.getUTCHours() * 60 + instant.getUTCMinutes();
  }
  return instant.getUTCHours() * 60 + instant.getUTCMinutes();
}

function getLocalDate(instant: Date, timezone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(instant);
    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;
    if (year && month && day) return `${year}-${month}-${day}`;
  } catch {
    return instant.toISOString().slice(0, 10);
  }
  return instant.toISOString().slice(0, 10);
}

function getSolarMinute(value: string | null): number | null {
  const match = value?.match(/T(\d{2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function weatherFamily(code: number | null): WeatherFamily {
  if (code === null) return "cloud";
  if (code >= 95) return "storm";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if (code >= 2 && code <= 3) return "cloud";
  if (code <= 1) return "clear";
  return "cloud";
}

export function timePhase(weather: WeatherData, instant: Date = new Date()): TimePhase {
  const localMinute = getLocalMinute(instant, weather.timezone);
  const solarDay = weather.daily.find((day) => day.date === getLocalDate(instant, weather.timezone));
  const sunrise = getSolarMinute(solarDay?.sunrise ?? weather.today.sunrise);
  const sunset = getSolarMinute(solarDay?.sunset ?? weather.today.sunset);

  if (sunrise !== null && sunset !== null && sunrise < sunset) {
    if (localMinute < sunrise - 30 || localMinute >= sunset + 60) return "night";
    if (localMinute < 11 * 60 && localMinute >= sunrise - 30) return "morning";
    if (localMinute >= sunset - 90) return "evening";
    return "afternoon";
  }

  const hour = Math.floor(localMinute / 60);
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 20) return "evening";
  return "night";
}

export function getEnvironmentalState(
  weather: WeatherData,
  instant: Date = new Date(),
): EnvironmentalState {
  const phase = timePhase(weather, instant);
  const family = weatherFamily(weather.current.weatherCode);
  const labels: Record<TimePhase, string> = {
    morning: "Morning atmosphere",
    afternoon: "Daylight atmosphere",
    evening: "Evening atmosphere",
    night: "Night atmosphere",
  };
  return { timePhase: phase, weatherFamily: family, key: `${phase}-${family}`, label: labels[phase] };
}
