"use client";

import { useState } from "react";
import type { Bookmark } from "@/types";

interface BookmarkCardProps {
  bookmark: Bookmark;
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
  busy,
  onToggleFavorite,
  onEdit,
  onDelete,
  onSelectTag,
}: BookmarkCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <article className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-xs transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={bookmark.url}
              target="_blank"
              rel="noopener noreferrer"
              className="line-clamp-1 text-base font-semibold text-zinc-950 underline-offset-4 hover:underline dark:text-zinc-50"
            >
              {bookmark.title}
            </a>
            {bookmark.tag && (
              <button
                type="button"
                onClick={() => onSelectTag(bookmark.tag!)}
                title={`Lọc theo nhãn "${bookmark.tag}"`}
                className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              >
                #{bookmark.tag}
              </button>
            )}
          </div>

          <a
            href={bookmark.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-xs text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
            title={bookmark.url}
          >
            {getDisplayHost(bookmark.url)} · {bookmark.url}
          </a>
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
              ? "border-amber-300 bg-amber-50 text-amber-600 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400"
              : "border-zinc-200 text-zinc-400 hover:border-zinc-300 hover:text-zinc-700 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:text-zinc-200"
          }`}
        >
          {bookmark.isFavorite ? "★" : "☆"}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 text-xs text-zinc-500 dark:border-zinc-900 dark:text-zinc-400">
        <span>Tạo lúc: {formatDate(bookmark.createdAt)}</span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => onEdit(bookmark)}
            className="rounded px-2 py-1 font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-zinc-900"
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
                className="rounded px-2 py-1 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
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
