import { afterEach, describe, expect, it, vi } from "vitest";
import { getWeatherAlerts } from "./alerts-service";

describe("weather alerts", () => {
  afterEach(() => vi.restoreAllMocks());

  it("normalizes official alert fields", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        features: [{
          id: "alert-1",
          properties: {
            headline: "Flood Warning",
            severity: "Severe",
            certainty: "Likely",
            urgency: "Expected",
            senderName: "National Weather Service",
            effective: "2026-12-04T12:00:00Z",
            expires: "2026-12-05T12:00:00Z",
          },
        }],
      }),
    }));

    const alerts = await getWeatherAlerts({
      id: "test",
      name: "Test",
      latitude: 40,
      longitude: -75,
    }, new AbortController().signal);

    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      id: "alert-1",
      title: "Flood Warning",
      severity: "Severe",
      source: "National Weather Service",
    });
  });

  it("returns no alerts for an unsupported or empty 404 response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    const alerts = await getWeatherAlerts({
      id: "test",
      name: "Test",
      latitude: 0,
      longitude: 0,
    }, new AbortController().signal);
    expect(alerts).toEqual([]);
  });

  it("does not call the US alert service for a known non-US location", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const alerts = await getWeatherAlerts({
      id: "london",
      name: "London",
      country: "United Kingdom",
      countryCode: "GB",
      latitude: 51.5074,
      longitude: -0.1278,
    }, new AbortController().signal);

    expect(alerts).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });
});
