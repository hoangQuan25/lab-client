import { apiFetch } from "@/lib/api/client";
import {
  mockCreateBookmark,
  mockDeleteBookmark,
  mockListBookmarks,
  mockUpdateBookmark,
} from "@/lib/api/mock-bookmarks";
import { env } from "@/lib/config/env";
import { normalizeTags } from "@/lib/validation/bookmark";
import type {
  Bookmark,
  BookmarkFilterParams,
  CreateBookmarkRequest,
  UpdateBookmarkRequest,
} from "@/types";

const BOOKMARKS_BASE_PATH = "/api/v1/bookmarks";

function buildFilterQuery(params?: BookmarkFilterParams): string {
  if (!params) {
    return "";
  }

  const searchParams = new URLSearchParams();
  for (const tag of normalizeTags(params.tags)) {
    searchParams.append("tags", tag);
  }

  if (typeof params.favorite === "boolean") {
    searchParams.set("favorite", String(params.favorite));
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

export function listBookmarks(
  params?: BookmarkFilterParams,
  signal?: AbortSignal,
): Promise<Bookmark[]> {
  if (env.authMode === "mock") {
    return mockListBookmarks(params);
  }

  return apiFetch<Bookmark[]>(
    `${BOOKMARKS_BASE_PATH}${buildFilterQuery(params)}`,
    {
      method: "GET",
      signal,
    },
  );
}

export function createBookmark(
  payload: CreateBookmarkRequest,
): Promise<Bookmark> {
  if (env.authMode === "mock") {
    return mockCreateBookmark(payload);
  }

  return apiFetch<Bookmark>(BOOKMARKS_BASE_PATH, {
    method: "POST",
    body: payload,
  });
}

export function updateBookmark(
  id: number,
  payload: UpdateBookmarkRequest,
): Promise<Bookmark> {
  if (env.authMode === "mock") {
    return mockUpdateBookmark(id, payload);
  }

  return apiFetch<Bookmark>(`${BOOKMARKS_BASE_PATH}/${id}`, {
    method: "PUT",
    body: payload,
  });
}

export function deleteBookmark(id: number): Promise<void> {
  if (env.authMode === "mock") {
    return mockDeleteBookmark(id);
  }

  return apiFetch<void>(`${BOOKMARKS_BASE_PATH}/${id}`, {
    method: "DELETE",
  });
}
