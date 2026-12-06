import { apiFetch } from "@/lib/api/client";
import { mockGetNews } from "@/lib/api/mock-hub";
import { env } from "@/lib/config/env";
import type { NewsFeedResponse } from "@/types";

export async function getNews(
  params: { topic?: string; limit?: number; random?: boolean } = {},
  signal?: AbortSignal,
): Promise<NewsFeedResponse> {
  if (env.authMode === "mock") {
    return mockGetNews(params.topic, params.limit);
  }

  const query = new URLSearchParams();
  if (params.topic) {
    query.set("topic", params.topic);
  }
  if (params.limit !== undefined) {
    query.set("limit", String(params.limit));
  }
  if (params.random !== undefined) {
    query.set("random", String(params.random));
  }
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<NewsFeedResponse>(`/api/v1/news${suffix}`, {
    method: "GET",
    signal,
  });
}
