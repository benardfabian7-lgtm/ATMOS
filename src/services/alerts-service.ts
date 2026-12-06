import type { LocationData, WeatherAlert } from "@/types/weather";

interface NwsFeature {
  id: string;
  properties: {
    headline?: string;
    severity?: string;
    certainty?: string;
    urgency?: string;
    description?: string;
    sent?: string;
    effective?: string;
    expires?: string;
    senderName?: string;
  };
}

interface NwsAlertResponse {
  features?: NwsFeature[];
}

export async function getWeatherAlerts(
  location: LocationData,
  signal: AbortSignal,
): Promise<WeatherAlert[]> {
  const countryCode = location.countryCode?.toUpperCase();
  const countryName = location.country?.toLowerCase();
  if (
    (countryCode && countryCode !== "US") ||
    (countryName &&
      countryName !== "united states" &&
      countryName !== "united states of america" &&
      countryName !== "usa")
  ) {
    return [];
  }

  const response = await fetch(
    `https://api.weather.gov/alerts/active?point=${location.latitude},${location.longitude}`,
    {
      signal,
      headers: { Accept: "application/geo+json" },
      cache: "no-store",
    },
  );

  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`Alert service returned ${response.status}`);

  const data = (await response.json()) as NwsAlertResponse;
  return (data.features ?? []).map((feature) => {
    const severity = feature.properties.severity ?? "Unknown";
    const normalizedSeverity: WeatherAlert["severity"] =
      severity === "Minor" ||
      severity === "Moderate" ||
      severity === "Severe" ||
      severity === "Extreme"
        ? severity
        : "Unknown";

    return {
      id: feature.id,
      title: feature.properties.headline || "Weather alert",
      severity: normalizedSeverity,
      certainty: feature.properties.certainty,
      urgency: feature.properties.urgency,
      description: feature.properties.description,
      issuedBy: feature.properties.senderName,
      effective: feature.properties.effective ?? feature.properties.sent ?? null,
      expires: feature.properties.expires ?? null,
      source: "National Weather Service",
    };
  });
}
