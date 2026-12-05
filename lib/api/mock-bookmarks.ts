import {
  normalizeTags,
  validateBookmarkInput,
} from "@/lib/validation/bookmark";
import {
  ApiError,
  type Bookmark,
  type BookmarkFilterParams,
  type CreateBookmarkRequest,
  type UpdateBookmarkRequest,
} from "@/types";

const MOCK_BOOKMARKS_STORAGE_KEY = "my_bookmark.mock_bookmarks";

interface LegacyStoredBookmark extends Omit<Bookmark, "tags"> {
  tags?: string[];
  tag?: string | null;
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function migrateStoredBookmark(item: LegacyStoredBookmark): Bookmark {
  const tags = Array.isArray(item.tags)
    ? normalizeTags(item.tags)
    : item.tag
      ? normalizeTags([item.tag])
      : [];

  return {
    id: item.id,
    title: item.title,
    url: item.url,
    tags,
    isFavorite: Boolean(item.isFavorite),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

function readMockBookmarks(): Bookmark[] {
  if (!isBrowser()) {
    return [];
  }

  const raw = window.localStorage.getItem(MOCK_BOOKMARKS_STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as LegacyStoredBookmark[];
    return Array.isArray(parsed) ? parsed.map(migrateStoredBookmark) : [];
  } catch {
    return [];
  }
}

function writeMockBookmarks(bookmarks: Bookmark[]): void {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(
    MOCK_BOOKMARKS_STORAGE_KEY,
    JSON.stringify(bookmarks),
  );
}

function sortBookmarksDesc(items: Bookmark[]): Bookmark[] {
  return [...items].sort((a, b) => {
    const timeDiff =
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (timeDiff !== 0) {
      return timeDiff;
    }
    return b.id - a.id;
  });
}

export async function mockListBookmarks(
  params?: BookmarkFilterParams,
): Promise<Bookmark[]> {
  let items = sortBookmarksDesc(readMockBookmarks());

  const tagFilters = normalizeTags(params?.tags);
  if (tagFilters.length > 0) {
    items = items.filter((item) =>
      tagFilters.every((filterTag) => item.tags.includes(filterTag)),
    );
  }

  if (typeof params?.favorite === "boolean") {
    items = items.filter((item) => item.isFavorite === params.favorite);
  }

  return items;
}

export async function mockCreateBookmark(
  payload: CreateBookmarkRequest,
): Promise<Bookmark> {
  const normalizedTags = normalizeTags(payload.tags);
  const errors = validateBookmarkInput({
    title: payload.title,
    url: payload.url,
    tags: normalizedTags,
  });

  if (Object.keys(errors).length > 0) {
    throw new ApiError({
      status: 400,
      error: "Bad Request",
      message: "Invalid request payload",
      timestamp: new Date().toISOString(),
      fieldErrors: errors as Record<string, string>,
    });
  }

  const existing = readMockBookmarks();
  const nextId =
    existing.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;
  const now = new Date().toISOString();

  const created: Bookmark = {
    id: nextId,
    title: payload.title.trim(),
    url: payload.url.trim(),
    tags: normalizedTags,
    isFavorite: Boolean(payload.isFavorite),
    createdAt: now,
    updatedAt: now,
  };

  writeMockBookmarks([created, ...existing]);
  return created;
}

export async function mockUpdateBookmark(
  id: number,
  payload: UpdateBookmarkRequest,
): Promise<Bookmark> {
  const existing = readMockBookmarks();
  const index = existing.findIndex((item) => item.id === id);

  if (index === -1) {
    throw new ApiError({
      status: 404,
      error: "Not Found",
      message: `Bookmark ${id} not found`,
      timestamp: new Date().toISOString(),
      fieldErrors: null,
    });
  }

  const current = existing[index];
  const nextTitle =
    payload.title !== undefined && payload.title !== null
      ? payload.title
      : current.title;
  const nextUrl =
    payload.url !== undefined && payload.url !== null
      ? payload.url
      : current.url;
  const nextTags =
    payload.tags !== undefined && payload.tags !== null
      ? normalizeTags(payload.tags)
      : current.tags;
  const nextFavorite =
    payload.isFavorite !== undefined && payload.isFavorite !== null
      ? payload.isFavorite
      : current.isFavorite;

  const errors = validateBookmarkInput({
    title: nextTitle,
    url: nextUrl,
    tags: nextTags,
  });

  if (Object.keys(errors).length > 0) {
    throw new ApiError({
      status: 400,
      error: "Bad Request",
      message: "Invalid request payload",
      timestamp: new Date().toISOString(),
      fieldErrors: errors as Record<string, string>,
    });
  }

  const updated: Bookmark = {
    ...current,
    title: nextTitle.trim(),
    url: nextUrl.trim(),
    tags: nextTags,
    isFavorite: nextFavorite,
    updatedAt: new Date().toISOString(),
  };

  const nextList = [...existing];
  nextList[index] = updated;
  writeMockBookmarks(nextList);

  return updated;
}

export async function mockDeleteBookmark(id: number): Promise<void> {
  const existing = readMockBookmarks();
  const nextList = existing.filter((item) => item.id !== id);

  if (nextList.length === existing.length) {
    throw new ApiError({
      status: 404,
      error: "Not Found",
      message: `Bookmark ${id} not found`,
      timestamp: new Date().toISOString(),
      fieldErrors: null,
    });
  }

  writeMockBookmarks(nextList);
}
