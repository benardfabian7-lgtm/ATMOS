import { describe, expect, it } from "vitest";
import { convertTemperature, convertWind, weatherLabel } from "./weather-format";

describe("weather formatting", () => {
  it("converts Celsius to Fahrenheit", () => {
    expect(convertTemperature(20, "imperial")).toBe("68°F");
  });

  it("preserves metric temperature output", () => {
    expect(convertTemperature(12, "metric")).toBe("12°C");
  });

  it("converts wind speed into all supported units", () => {
    expect(convertWind(36, "kmh")).toBe("36 km/h");
    expect(convertWind(36, "ms")).toBe("10.0 m/s");
    expect(convertWind(36, "mph")).toBe("22 mph");
  });

  it("does not fabricate missing values", () => {
    expect(convertTemperature(null, "metric")).toBe("—");
    expect(convertWind(null, "mph")).toBe("—");
  });

  it("labels clear, rain, and missing conditions", () => {
    expect(weatherLabel(0)).toBe("Clear sky");
    expect(weatherLabel(61)).toBe("Rain");
    expect(weatherLabel(null)).toBe("No data");
  });
});
