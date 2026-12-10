import { apiFetch } from "@/lib/api/client";
import {
  mockFindTokyoTransitRoutes,
  mockGetStationTimetable,
  mockGetTokyoTransit,
  mockGetTokyoTransitMetadata,
} from "@/lib/api/mock-hub";
import { env } from "@/lib/config/env";
import type {
  StationTimetableResponse,
  TransitMetadataResponse,
  TransitOverviewResponse,
  TransitRouteResponse,
} from "@/types";

export async function getTokyoTransit(
  refresh = false,
  signal?: AbortSignal,
): Promise<TransitOverviewResponse> {
  if (env.authMode === "mock") {
    return mockGetTokyoTransit();
  }

  const query = new URLSearchParams({
    refresh: String(refresh),
  });

  return apiFetch<TransitOverviewResponse>(
    `/api/v1/transit/tokyo?${query.toString()}`,
    {
      method: "GET",
      signal,
    },
  );
}

export async function getTokyoTransitMetadata(
  signal?: AbortSignal,
): Promise<TransitMetadataResponse> {
  if (env.authMode === "mock") {
    return mockGetTokyoTransitMetadata();
  }

  return apiFetch<TransitMetadataResponse>("/api/v1/transit/tokyo/metadata", {
    method: "GET",
    signal,
  });
}

export async function findTokyoTransitRoutes(
  fromHubId: string,
  toHubId: string,
  signal?: AbortSignal,
): Promise<TransitRouteResponse> {
  if (env.authMode === "mock") {
    return mockFindTokyoTransitRoutes(fromHubId, toHubId);
  }

  const query = new URLSearchParams({
    from: fromHubId,
    to: toHubId,
  });

  return apiFetch<TransitRouteResponse>(
    `/api/v1/transit/tokyo/route?${query.toString()}`,
    {
      method: "GET",
      signal,
    },
  );
}

export async function getStationTimetable(
  hubId: string,
  signal?: AbortSignal,
): Promise<StationTimetableResponse> {
  if (env.authMode === "mock") {
    return mockGetStationTimetable(hubId);
  }

  return apiFetch<StationTimetableResponse>(
    `/api/v1/transit/tokyo/stations/${encodeURIComponent(hubId)}/timetable`,
    {
      method: "GET",
      signal,
    },
  );
}
