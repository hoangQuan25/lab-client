import { apiFetch } from "@/lib/api/client";
import { mockGetCurrencyRate } from "@/lib/api/mock-hub";
import { env } from "@/lib/config/env";
import type { CurrencyRateResponse } from "@/types";

export async function getCurrencyRate(
  from: string,
  to: string,
  refresh = false,
  signal?: AbortSignal,
): Promise<CurrencyRateResponse> {
  if (env.authMode === "mock") {
    return mockGetCurrencyRate(from, to);
  }

  const query = new URLSearchParams({
    from,
    to,
    refresh: String(refresh),
  });

  return apiFetch<CurrencyRateResponse>(
    `/api/v1/currency/rate?${query.toString()}`,
    {
      method: "GET",
      signal,
    },
  );
}
