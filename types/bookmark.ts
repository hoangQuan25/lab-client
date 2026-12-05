export interface Bookmark {
  id: number;
  title: string;
  url: string;
  tag: string | null;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBookmarkRequest {
  title: string;
  url: string;
  tag?: string | null;
  isFavorite?: boolean;
}

/**
 * Partial update payload for PUT /api/v1/bookmarks/{id}.
 * Omitted or null fields preserve the current value; send `tag: ""` to clear `tag` to null.
 */
export interface UpdateBookmarkRequest {
  title?: string | null;
  url?: string | null;
  tag?: string | null;
  isFavorite?: boolean | null;
}

export interface BookmarkFilterParams {
  tag?: string;
  favorite?: boolean;
}
