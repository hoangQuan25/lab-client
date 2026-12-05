"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  BOOKMARK_LIMITS,
  validateBookmarkInput,
  type BookmarkFieldErrors,
} from "@/lib/validation/bookmark";
import { ApiError, type Bookmark } from "@/types";

export interface BookmarkFormValues {
  title: string;
  url: string;
  tag: string;
  isFavorite: boolean;
}

interface BookmarkFormModalProps {
  editingBookmark: Bookmark | null;
  onClose: () => void;
  onSubmit: (values: BookmarkFormValues) => Promise<void>;
}

export function BookmarkFormModal({
  editingBookmark,
  onClose,
  onSubmit,
}: BookmarkFormModalProps) {
  const [title, setTitle] = useState(editingBookmark?.title ?? "");
  const [url, setUrl] = useState(editingBookmark?.url ?? "");
  const [tag, setTag] = useState(editingBookmark?.tag ?? "");
  const [isFavorite, setIsFavorite] = useState(
    editingBookmark?.isFavorite ?? false,
  );
  const [fieldErrors, setFieldErrors] = useState<BookmarkFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [submitting, onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const validationErrors = validateBookmarkInput({ title, url, tag });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      await onSubmit({
        title: title.trim(),
        url: url.trim(),
        tag: tag.trim(),
        isFavorite,
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          setFieldErrors({
            title: err.fieldErrors.title,
            url: err.fieldErrors.url,
            tag: err.fieldErrors.tag,
          });
        }
        setFormError(err.message);
      } else {
        setFormError(
          err instanceof Error ? err.message : "Không thể lưu bookmark.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bookmark-modal-title"
        className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2
            id="bookmark-modal-title"
            className="text-lg font-semibold text-zinc-950 dark:text-zinc-50"
          >
            {editingBookmark ? "Chỉnh sửa bookmark" : "Thêm bookmark mới"}
          </h2>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-md px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
          >
            ✕
          </button>
        </div>

        {formError && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="bookmark-title"
              className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Tiêu đề <span className="text-red-500">*</span>
            </label>
            <input
              id="bookmark-title"
              type="text"
              maxLength={BOOKMARK_LIMITS.TITLE_MAX_LENGTH}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: AWS ECS Fargate Documentation"
              className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-300"
            />
            {fieldErrors.title && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="bookmark-url"
              className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              URL <span className="text-red-500">*</span>
            </label>
            <input
              id="bookmark-url"
              type="url"
              maxLength={BOOKMARK_LIMITS.URL_MAX_LENGTH}
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://docs.aws.amazon.com/..."
              className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-300"
            />
            {fieldErrors.url && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {fieldErrors.url}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="bookmark-tag"
              className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
            >
              Nhãn (tag)
            </label>
            <input
              id="bookmark-tag"
              type="text"
              maxLength={BOOKMARK_LIMITS.TAG_MAX_LENGTH}
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="aws, java, docs (để trống nếu không gắn nhãn)"
              className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-300"
            />
            {fieldErrors.tag && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {fieldErrors.tag}
              </p>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-800 dark:text-zinc-200">
            <input
              type="checkbox"
              checked={isFavorite}
              onChange={(e) => setIsFavorite(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900 dark:border-zinc-700"
            />
            Đánh dấu yêu thích
          </label>

          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              {submitting
                ? "Đang lưu..."
                : editingBookmark
                  ? "Cập nhật"
                  : "Thêm bookmark"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
