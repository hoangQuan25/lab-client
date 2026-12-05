"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  BOOKMARK_LIMITS,
  parseTagsInput,
  validateBookmarkInput,
  type BookmarkFieldErrors,
} from "@/lib/validation/bookmark";
import { ApiError, type Bookmark } from "@/types";

export interface BookmarkFormValues {
  title: string;
  url: string;
  tags: string[];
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
  const [tagsInput, setTagsInput] = useState(
    (editingBookmark?.tags ?? []).join(", "),
  );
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

    const parsedTags = parseTagsInput(tagsInput);
    const validationErrors = validateBookmarkInput({
      title,
      url,
      tags: parsedTags,
    });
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
        tags: parsedTags,
        isFavorite,
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          setFieldErrors({
            title: err.fieldErrors.title,
            url: err.fieldErrors.url,
            tags: err.fieldErrors.tags,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bookmark-modal-title"
        className="w-full max-w-lg rounded-xl border border-sky-200/80 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2
            id="bookmark-modal-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-50"
          >
            {editingBookmark ? "Chỉnh sửa bookmark" : "Thêm bookmark mới"}
          </h2>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-sky-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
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
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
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
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus:border-blue-400"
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
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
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
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus:border-blue-400"
            />
            {fieldErrors.url && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {fieldErrors.url}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="bookmark-tags"
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Nhãn (tags)
            </label>
            <input
              id="bookmark-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="aws, cognito, java (phân tách bằng dấu phẩy)"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus:border-blue-400"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Nhập nhiều nhãn cách nhau bằng dấu phẩy, mỗi nhãn tối đa{" "}
              {BOOKMARK_LIMITS.TAG_MAX_LENGTH} ký tự.
            </p>
            {fieldErrors.tags && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {fieldErrors.tags}
              </p>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={isFavorite}
              onChange={(e) => setIsFavorite(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-emerald-600 focus:ring-emerald-500 dark:border-slate-700"
            />
            Đánh dấu yêu thích
          </label>

          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-sky-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-400"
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
