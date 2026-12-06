import { describe, expect, it } from "vitest";
import type { WeatherData } from "@/types/weather";
import { getEnvironmentalState, timePhase, weatherFamily } from "./environment";

function weather(overrides: Partial<WeatherData["current"]> = {}): WeatherData {
  return {
    location: { id: "test", name: "Test", latitude: 0, longitude: 0 },
    timezone: "Europe/London",
    timezoneAbbreviation: "GMT",
    utcOffsetSeconds: 0,
    current: {
      time: "2026-12-04T10:30",
      temperature: 12,
      apparentTemperature: 10,
      humidity: 70,
      windSpeed: 10,
      windDirection: 180,
      precipitation: 0,
      weatherCode: 0,
      pressure: 1012,
      visibility: null,
      ...overrides,
    },
    today: { temperatureMax: 14, temperatureMin: 8, sunrise: "2026-12-04T07:30", sunset: "2026-12-04T16:30" },
    hourly: [],
    daily: [],
    airQuality: null,
    fetchedAt: "2026-12-04T10:30:00Z",
  };
}

describe("environmental engine", () => {
  it("uses the location-local hour to classify morning", () => {
    expect(timePhase(weather(), new Date("2026-12-04T10:30:00Z"))).toBe("morning");
  });

  it("uses sunset to classify evening", () => {
    expect(timePhase(weather(), new Date("2026-12-04T16:00:00Z"))).toBe("evening");
  });

  it("uses the selected location timezone instead of the device timezone", () => {
    const losAngeles = weather();
    losAngeles.timezone = "America/Los_Angeles";
    expect(timePhase(losAngeles, new Date("2026-12-04T10:30:00Z"))).toBe("night");
  });

  it("uses the selected local date's sunrise after midnight", () => {
    const nextDay = weather();
    nextDay.daily = [{
      date: "2026-12-05",
      weatherCode: 0,
      temperatureMax: 10,
      temperatureMin: 5,
      precipitationProbability: 0,
      sunrise: "2026-12-05T08:30",
      sunset: "2026-12-05T16:30",
    }];
    expect(timePhase(nextDay, new Date("2026-12-05T07:45:00Z"))).toBe("night");
  });

  it("falls back to location-local clock when solar times are missing", () => {
    const noSunData = weather();
    noSunData.today.sunrise = null;
    noSunData.today.sunset = null;
    expect(timePhase(noSunData, new Date("2026-12-04T22:00:00Z"))).toBe("night");
  });

  it("combines weather and time into a coherent state", () => {
    expect(getEnvironmentalState(weather({ weatherCode: 61 }), new Date("2026-12-04T10:30:00Z")).key).toBe("morning-rain");
  });

  it("normalizes weather codes", () => {
    expect(weatherFamily(95)).toBe("storm");
    expect(weatherFamily(45)).toBe("fog");
    expect(weatherFamily(71)).toBe("snow");
    expect(weatherFamily(85)).toBe("snow");
    expect(weatherFamily(null)).toBe("cloud");
  });
});
