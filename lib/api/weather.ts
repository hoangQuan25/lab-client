import { apiFetch } from "@/lib/api/client";
import { mockGetWeather } from "@/lib/api/mock-hub";
import { env } from "@/lib/config/env";
import type { WeatherResponse } from "@/types";

export async function getWeather(
  coords?: { lat: number; lon: number },
  signal?: AbortSignal,
): Promise<WeatherResponse> {
  if (env.authMode === "mock") {
    return mockGetWeather(coords?.lat, coords?.lon);
  }

  const query = new URLSearchParams();
  if (coords) {
    query.set("lat", coords.lat.toFixed(4));
    query.set("lon", coords.lon.toFixed(4));
  }
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<WeatherResponse>(`/api/v1/weather${suffix}`, {
    method: "GET",
    signal,
  });
}
