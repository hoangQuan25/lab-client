"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BookmarkCard } from "@/features/bookmarks/bookmark-card";
import {
  BookmarkFilters,
  type FavoriteFilterValue,
} from "@/features/bookmarks/bookmark-filters";
import {
  BookmarkFormModal,
  type BookmarkFormValues,
} from "@/features/bookmarks/bookmark-form-modal";
import { useAuth } from "@/hooks/use-auth";
import {
  createBookmark,
  deleteBookmark,
  listBookmarks,
  updateBookmark,
} from "@/lib/api/bookmarks";
import { ApiError, type Bookmark, type BookmarkFilterParams } from "@/types";

function toFavoriteParam(value: FavoriteFilterValue): boolean | undefined {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
}

export function BookmarkWorkspace() {
  const { status, user, authMode, isConfigured, signOut } = useAuth();

  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [knownTags, setKnownTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [tagInput, setTagInput] = useState("");
  const [activeTag, setActiveTag] = useState("");
  const [favoriteFilter, setFavoriteFilter] =
    useState<FavoriteFilterValue>("all");
  const [reloadNonce, setReloadNonce] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);

  const mergeKnownTags = useCallback((items: Bookmark[]) => {
    setKnownTags((prev) => {
      const next = new Set(prev);
      for (const item of items) {
        if (item.tag) {
          next.add(item.tag);
        }
      }
      return Array.from(next).sort((a, b) => a.localeCompare(b));
    });
  }, []);

  useEffect(() => {
    if (status !== "authenticated") {
      return;
    }

    const controller = new AbortController();
    const params: BookmarkFilterParams = {
      tag: activeTag || undefined,
      favorite: toFavoriteParam(favoriteFilter),
    };

    const load = async () => {
      setLoading(true);
      setErrorMessage(null);
      try {
        const items = await listBookmarks(params, controller.signal);
        if (controller.signal.aborted) return;
        setBookmarks(items);
        mergeKnownTags(items);
      } catch (err) {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) {
          setErrorMessage(
            "Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.",
          );
        } else {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Không thể tải danh sách bookmark.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      controller.abort();
    };
  }, [status, activeTag, favoriteFilter, reloadNonce, mergeKnownTags]);

  function triggerReload() {
    setReloadNonce((n) => n + 1);
  }

  function handleApplyTag(tag: string) {
    setActiveTag(tag);
  }

  function handleSelectTagFromCard(tag: string) {
    const nextTag = activeTag === tag ? "" : tag;
    setTagInput(nextTag);
    setActiveTag(nextTag);
  }

  function handleResetFilters() {
    setTagInput("");
    setActiveTag("");
    setFavoriteFilter("all");
  }

  function handleOpenCreate() {
    setEditingBookmark(null);
    setModalOpen(true);
  }

  function handleOpenEdit(bookmark: Bookmark) {
    setEditingBookmark(bookmark);
    setModalOpen(true);
  }

  async function handleFormSubmit(values: BookmarkFormValues) {
    if (editingBookmark) {
      const updated = await updateBookmark(editingBookmark.id, {
        title: values.title,
        url: values.url,
        // Backend clears tag to null only when an empty string is explicitly sent.
        tag: values.tag === "" ? "" : values.tag,
        isFavorite: values.isFavorite,
      });

      if (updated.tag) {
        mergeKnownTags([updated]);
      }
      triggerReload();
    } else {
      const created = await createBookmark({
        title: values.title,
        url: values.url,
        tag: values.tag || null,
        isFavorite: values.isFavorite,
      });

      if (created.tag) {
        mergeKnownTags([created]);
      }
      triggerReload();
    }
  }

  async function handleToggleFavorite(bookmark: Bookmark) {
    setBusyId(bookmark.id);
    setErrorMessage(null);
    try {
      const updated = await updateBookmark(bookmark.id, {
        isFavorite: !bookmark.isFavorite,
      });

      setBookmarks((prev) => {
        if (favoriteFilter === "true" && !updated.isFavorite) {
          return prev.filter((item) => item.id !== updated.id);
        }
        if (favoriteFilter === "false" && updated.isFavorite) {
          return prev.filter((item) => item.id !== updated.id);
        }
        return prev.map((item) => (item.id === updated.id ? updated : item));
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Không thể cập nhật trạng thái yêu thích.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: number) {
    setBusyId(id);
    setErrorMessage(null);
    try {
      await deleteBookmark(id);
      setBookmarks((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Không thể xóa bookmark.",
      );
    } finally {
      setBusyId(null);
    }
  }

  if (status === "loading") {
    return (
      <section className="flex flex-1 items-center justify-center py-12">
        <p className="text-sm text-zinc-500">
          Đang kiểm tra trạng thái đăng nhập...
        </p>
      </section>
    );
  }

  if (status !== "authenticated" || !user) {
    return (
      <section className="flex flex-1 flex-col items-start justify-center gap-6 py-12">
        <span className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
          Next.js Static Export · Amazon Cognito · Spring Boot API
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
          Quản lý bookmark cá nhân với my-bookmark
        </h1>
        <p className="max-w-xl text-base leading-7 text-zinc-600 dark:text-zinc-400">
          Lưu trữ, gắn nhãn và đánh dấu yêu thích các đường dẫn tài liệu quan
          trọng của bạn với dữ liệu được cô lập riêng theo từng tài khoản.
        </p>

        {!isConfigured && (
          <div className="max-w-xl rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            Chưa cấu hình Amazon Cognito trong biến môi trường. Khi chạy local
            chưa có AWS Cognito, bạn có thể tạo <code>.env.local</code> với{" "}
            <code>NEXT_PUBLIC_AUTH_MODE=mock</code> để test luồng đăng
            nhập/đăng ký và CRUD bookmark.
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Đăng nhập
          </Link>
          <Link
            href="/register"
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
          >
            Tạo tài khoản
          </Link>
        </div>
      </section>
    );
  }

  const hasActiveFilters = Boolean(activeTag || favoriteFilter !== "all");

  return (
    <section className="flex flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Bookmark của bạn
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {bookmarks.length} bookmark
            {activeTag ? ` · nhãn #${activeTag}` : ""}
            {favoriteFilter === "true"
              ? " · chỉ yêu thích"
              : favoriteFilter === "false"
                ? " · chưa yêu thích"
                : ""}
          </p>
        </div>
      </div>

      {authMode === "mock" && (
        <div className="rounded-lg border border-sky-300 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200">
          Đang chạy ở chế độ <strong>Mock Local</strong> — dữ liệu bookmark được
          lưu tạm trong <code>localStorage</code> trên trình duyệt thay vì gọi
          Backend API.
        </div>
      )}

      <BookmarkFilters
        activeTag={activeTag}
        tagInput={tagInput}
        favoriteFilter={favoriteFilter}
        availableTags={knownTags}
        loading={loading}
        onTagInputChange={setTagInput}
        onApplyTag={handleApplyTag}
        onChangeFavorite={setFavoriteFilter}
        onRefresh={triggerReload}
        onCreateClick={handleOpenCreate}
      />

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 p-3.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          <span>{errorMessage}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={triggerReload}
              className="rounded border border-red-300 px-2.5 py-1 text-xs font-medium hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-900/40"
            >
              Thử lại
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      )}

      {loading && bookmarks.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-zinc-200 py-16 dark:border-zinc-800">
          <p className="text-sm text-zinc-500">Đang tải danh sách bookmark...</p>
        </div>
      ) : bookmarks.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-200 px-6 py-16 text-center dark:border-zinc-800">
          <p className="text-base font-medium text-zinc-900 dark:text-zinc-100">
            {hasActiveFilters
              ? "Không có bookmark nào khớp bộ lọc hiện tại"
              : "Bạn chưa có bookmark nào"}
          </p>
          <p className="max-w-md text-sm text-zinc-500 dark:text-zinc-400">
            {hasActiveFilters
              ? "Thử xóa bộ lọc nhãn hoặc đổi trạng thái yêu thích để xem lại toàn bộ danh sách."
              : "Hãy lưu đường dẫn đầu tiên của bạn để dễ dàng tìm lại khi cần."}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-1 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
            >
              Đặt lại bộ lọc
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="mt-1 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              + Thêm bookmark đầu tiên
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {bookmarks.map((bookmark) => (
            <BookmarkCard
              key={bookmark.id}
              bookmark={bookmark}
              busy={busyId === bookmark.id}
              onToggleFavorite={handleToggleFavorite}
              onEdit={handleOpenEdit}
              onDelete={handleDelete}
              onSelectTag={handleSelectTagFromCard}
            />
          ))}
        </div>
      )}

      {modalOpen && (
        <BookmarkFormModal
          key={editingBookmark?.id ?? "new"}
          editingBookmark={editingBookmark}
          onClose={() => setModalOpen(false)}
          onSubmit={handleFormSubmit}
        />
      )}
    </section>
  );
}

