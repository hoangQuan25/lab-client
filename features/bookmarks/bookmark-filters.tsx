"use client";

import type { FormEvent } from "react";
import { parseTagsInput } from "@/lib/validation/bookmark";

export type FavoriteFilterValue = "all" | "true" | "false";

interface BookmarkFiltersProps {
  activeTags: string[];
  tagInput: string;
  favoriteFilter: FavoriteFilterValue;
  availableTags: string[];
  loading: boolean;
  onTagInputChange: (value: string) => void;
  onApplyTags: (tags: string[]) => void;
  onToggleTag: (tag: string) => void;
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
  activeTags,
  tagInput,
  favoriteFilter,
  availableTags,
  loading,
  onTagInputChange,
  onApplyTags,
  onToggleTag,
  onChangeFavorite,
  onRefresh,
  onCreateClick,
}: BookmarkFiltersProps) {
  function handleTagSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onApplyTags(parseTagsInput(tagInput));
  }

  function handleClearTags() {
    onTagInputChange("");
    onApplyTags([]);
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-sky-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={handleTagSubmit}
          className="flex flex-1 items-center gap-2"
        >
          <input
            type="text"
            value={tagInput}
            onChange={(e) => onTagInputChange(e.target.value)}
            placeholder="Lọc theo nhiều tag (vd: aws, cognito)..."
            aria-label="Lọc theo nhãn"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 sm:max-w-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus:border-blue-400"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-md border border-blue-200 bg-sky-50 px-3 py-1.5 text-sm font-medium text-blue-700 transition-colors hover:bg-sky-100 disabled:opacity-50 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/70"
          >
            Lọc
          </button>
          {(activeTags.length > 0 || tagInput) && (
            <button
              type="button"
              disabled={loading}
              onClick={handleClearTags}
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              Xóa lọc
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Lọc theo yêu thích"
            className="inline-flex rounded-md border border-sky-200/80 bg-sky-50/50 p-0.5 dark:border-slate-700 dark:bg-slate-950"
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
                      ? "bg-blue-600 text-white dark:bg-blue-500 dark:text-white"
                      : "text-slate-600 hover:text-blue-700 dark:text-slate-400 dark:hover:text-sky-300"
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
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-sky-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Làm mới
          </button>

          <button
            type="button"
            onClick={onCreateClick}
            className="rounded-md bg-emerald-600 px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
          >
            + Thêm bookmark
          </button>
        </div>
      </div>

      {availableTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
          <span className="mr-1 text-xs text-slate-500 dark:text-slate-400">
            Nhãn (AND):
          </span>
          {availableTags.map((tag) => {
            const isSelected = activeTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                disabled={loading}
                onClick={() => onToggleTag(tag)}
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? "border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950"
                    : "border-sky-200 bg-sky-50 text-blue-700 hover:bg-sky-100 dark:border-sky-800/80 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/70"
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
