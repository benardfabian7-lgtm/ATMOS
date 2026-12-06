import type { LocationData } from "@/types/weather";

interface GeocodingResult {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  country_code?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

interface GeocodingResponse {
  results?: GeocodingResult[];
}

export async function searchLocations(query: string, signal: AbortSignal): Promise<LocationData[]> {
  const params = new URLSearchParams({ name: query, count: "8", language: "en", format: "json" });
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, {
    signal,
  });
  if (!response.ok) throw new Error(`Location search returned ${response.status}`);
  const data = (await response.json()) as GeocodingResponse;
  return (data.results ?? []).map((item) => ({
    id: String(item.id),
    name: item.name,
    region: item.admin1,
    country: item.country,
    countryCode: item.country_code?.toUpperCase(),
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone,
  }));
}

export async function reverseGeocode(latitude: number, longitude: number, signal: AbortSignal): Promise<LocationData> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
    { signal, headers: { "Accept-Language": "en" } },
  );
  if (!response.ok) throw new Error(`Reverse geocoding returned ${response.status}`);
  const result = await response.json();
  const address = result.address ?? {};
  const name =
    address.city ?? address.town ?? address.village ?? address.suburb ?? address.county ?? "Detected location";
  return {
    id: `${latitude.toFixed(4)},${longitude.toFixed(4)}`,
    name,
    region: address.state,
    country: address.country,
    countryCode: typeof address.country_code === "string" ? address.country_code.toUpperCase() : undefined,
    latitude,
    longitude,
  };
}
