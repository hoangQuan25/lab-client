"use client";

import type { FormEvent } from "react";

export type FavoriteFilterValue = "all" | "true" | "false";

interface BookmarkFiltersProps {
  activeTag: string;
  tagInput: string;
  favoriteFilter: FavoriteFilterValue;
  availableTags: string[];
  loading: boolean;
  onTagInputChange: (value: string) => void;
  onApplyTag: (tag: string) => void;
  onChangeFavorite: (value: FavoriteFilterValue) => void;
  onRefresh: () => void;
  onCreateClick: () => void;
}

const FAVORITE_OPTIONS: { value: FavoriteFilterValue; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "true", label: "Yêu thích" },
  { value: "false", label: "Chưa thích" },
];

export function BookmarkFilters({
  activeTag,
  tagInput,
  favoriteFilter,
  availableTags,
  loading,
  onTagInputChange,
  onApplyTag,
  onChangeFavorite,
  onRefresh,
  onCreateClick,
}: BookmarkFiltersProps) {
  function handleTagSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onApplyTag(tagInput.trim());
  }

  function handleSelectTag(tag: string) {
    const nextTag = activeTag === tag ? "" : tag;
    onTagInputChange(nextTag);
    onApplyTag(nextTag);
  }

  function handleClearTag() {
    onTagInputChange("");
    onApplyTag("");
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={handleTagSubmit}
          className="flex flex-1 items-center gap-2"
        >
          <input
            type="text"
            value={tagInput}
            onChange={(e) => onTagInputChange(e.target.value)}
            placeholder="Lọc theo tag chính xác (vd: aws, java)..."
            aria-label="Lọc theo nhãn"
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-950 outline-none focus:border-zinc-900 sm:max-w-xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-300"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
          >
            Lọc
          </button>
          {(activeTag || tagInput) && (
            <button
              type="button"
              disabled={loading}
              onClick={handleClearTag}
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
            >
              Xóa lọc
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Lọc theo yêu thích"
            className="inline-flex rounded-md border border-zinc-200 p-0.5 dark:border-zinc-800"
          >
            {FAVORITE_OPTIONS.map((option) => {
              const selected = favoriteFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={loading}
                  onClick={() => onChangeFavorite(option.value)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    selected
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            Làm mới
          </button>

          <button
            type="button"
            onClick={onCreateClick}
            className="rounded-md bg-zinc-900 px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            + Thêm bookmark
          </button>
        </div>
      </div>

      {availableTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-900">
          <span className="mr-1 text-xs text-zinc-500">Nhãn:</span>
          {availableTags.map((tag) => {
            const isSelected = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                disabled={loading}
                onClick={() => handleSelectTag(tag)}
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                }`}
              >
                #{tag}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
