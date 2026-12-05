"use client";

import { useState } from "react";
import type { Bookmark } from "@/types";

interface BookmarkCardProps {
  bookmark: Bookmark;
  activeTags: string[];
  busy: boolean;
  onToggleFavorite: (bookmark: Bookmark) => Promise<void>;
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (id: number) => Promise<void>;
  onSelectTag: (tag: string) => void;
}

function getDisplayHost(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function BookmarkCard({
  bookmark,
  activeTags,
  busy,
  onToggleFavorite,
  onEdit,
  onDelete,
  onSelectTag,
}: BookmarkCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <article className="flex flex-col justify-between gap-3 rounded-xl border border-sky-200/80 bg-white p-4 shadow-xs transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-sky-700">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={bookmark.url}
              target="_blank"
              rel="noopener noreferrer"
              className="line-clamp-1 text-base font-semibold text-slate-900 underline-offset-4 hover:text-blue-600 hover:underline dark:text-slate-50 dark:hover:text-blue-400"
            >
              {bookmark.title}
            </a>
          </div>

          <a
            href={bookmark.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-xs text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
            title={bookmark.url}
          >
            {getDisplayHost(bookmark.url)} · {bookmark.url}
          </a>

          {bookmark.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {bookmark.tags.map((tag) => {
                const isSelected = activeTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onSelectTag(tag)}
                    title={
                      isSelected
                        ? `Bỏ lọc nhãn "${tag}"`
                        : `Lọc theo nhãn "${tag}"`
                    }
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

        <button
          type="button"
          disabled={busy}
          onClick={() => void onToggleFavorite(bookmark)}
          aria-label={
            bookmark.isFavorite ? "Bỏ yêu thích" : "Đánh dấu yêu thích"
          }
          title={bookmark.isFavorite ? "Bỏ yêu thích" : "Đánh dấu yêu thích"}
          className={`shrink-0 rounded-md border px-2.5 py-1 text-sm transition-colors disabled:opacity-50 ${
            bookmark.isFavorite
              ? "border-emerald-300 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400"
              : "border-slate-200 text-slate-400 hover:border-blue-300 hover:text-blue-600 dark:border-slate-700 dark:hover:border-sky-700 dark:hover:text-sky-400"
          }`}
        >
          {bookmark.isFavorite ? "★" : "☆"}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span>Tạo lúc: {formatDate(bookmark.createdAt)}</span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => onEdit(bookmark)}
            className="rounded px-2 py-1 font-medium text-blue-700 transition-colors hover:bg-sky-50 disabled:opacity-50 dark:text-sky-300 dark:hover:bg-slate-800"
          >
            Sửa
          </button>

          {!confirmingDelete ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmingDelete(true)}
              className="rounded px-2 py-1 font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              Xóa
            </button>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onDelete(bookmark.id)}
                className="rounded bg-red-600 px-2 py-1 font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                Xác nhận
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmingDelete(false)}
                className="rounded px-2 py-1 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                Hủy
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
