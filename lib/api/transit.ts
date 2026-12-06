import { apiFetch } from "@/lib/api/client";
import { mockGetTokyoTransit } from "@/lib/api/mock-hub";
import { env } from "@/lib/config/env";
import type { TransitOverviewResponse } from "@/types";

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
