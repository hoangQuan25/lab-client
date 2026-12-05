export interface Bookmark {
  id: number;
  title: string;
  url: string;
  tags: string[];
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBookmarkRequest {
  title: string;
  url: string;
  tags?: string[] | null;
  isFavorite?: boolean;
}

/**
 * Partial update payload for PUT /api/v1/bookmarks/{id}.
 * Omitted or null fields preserve current tags; send `tags: []` to clear all tags.
 */
export interface UpdateBookmarkRequest {
  title?: string | null;
  url?: string | null;
  tags?: string[] | null;
  isFavorite?: boolean | null;
}

export interface BookmarkFilterParams {
  tags?: string[];
  favorite?: boolean;
}
