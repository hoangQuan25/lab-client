"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  CATEGORY_STYLES,
  formatVietnameseDate,
  getTodayIsoDate,
} from "@/features/hub/calendar-constants";
import {
  formatCountdownRemaining,
  type AddCountdownResult,
} from "@/features/hub/countdown-utils";
import { listCalendarNotes } from "@/lib/api/calendar";
import type { CalendarNote } from "@/types";

const PAGE_SIZE = 5;

interface CountdownPickerModalProps {
  open: boolean;
  existingNoteIds: number[];
  onClose: () => void;
  onConfirm: (note: CalendarNote) => Promise<AddCountdownResult>;
}

export function CountdownPickerModal({
  open,
  existingNoteIds,
  onClose,
  onConfirm,
}: CountdownPickerModalProps) {
  const todayIso = getTodayIsoDate();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notes, setNotes] = useState<CalendarNote[]>([]);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || typeof document === "undefined") {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    const currentYear = new Date().getFullYear();
    const targetYears = [currentYear, currentYear + 1, currentYear + 2];

    const loadAllUpcoming = async () => {
      setLoading(true);
      setErrorMessage(null);
      setSelectedId(null);
      setPage(1);
      try {
        const batches = await Promise.all(
          targetYears.map((y) =>
            listCalendarNotes(y, undefined, controller.signal),
          ),
        );
        if (controller.signal.aborted) return;

        const today = getTodayIsoDate();
        const deduped = new Map<number, CalendarNote>();
        for (const batch of batches) {
          for (const note of batch) {
            if (note.startDate >= today && !deduped.has(note.id)) {
              deduped.set(note.id, note);
            }
          }
        }

        const sorted = Array.from(deduped.values()).sort(
          (a, b) =>
            a.startDate.localeCompare(b.startDate) || a.id - b.id,
        );
        setNotes(sorted);
      } catch (err) {
        if (controller.signal.aborted) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách ghi chú lịch.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void loadAllUpcoming();
    return () => controller.abort();
  }, [open]);

  const totalPages = Math.max(1, Math.ceil(notes.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedNotes = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return notes.slice(start, start + PAGE_SIZE);
  }, [notes, safePage]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedId) ?? null,
    [notes, selectedId],
  );

  if (!open || typeof document === "undefined") {
    return null;
  }

  async function handleConfirm() {
    if (!selectedNote || submitting) return;
    setSubmitting(true);
    try {
      const result = await onConfirm(selectedNote);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="countdown-picker-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h2
              id="countdown-picker-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-50"
            >
              Chọn ghi chú để đếm ngược
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Danh sách các ghi chú sắp tới, xếp từ gần nhất đến xa nhất
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Đóng hộp thoại"
          >
            ✕
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
          >
            {errorMessage}
          </div>
        )}

        {loading ? (
          <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Đang tải danh sách ghi chú...
          </div>
        ) : notes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Không có ghi chú nào từ hôm nay trở đi để thêm bộ đếm ngược.
          </div>
        ) : (
          <div className="space-y-3">
            <ul className="space-y-2">
              {pagedNotes.map((note) => {
                const style = CATEGORY_STYLES[note.category];
                const alreadyAdded = existingNoteIds.includes(note.id);
                const selected = selectedId === note.id;
                const remaining = formatCountdownRemaining(
                  todayIso,
                  note.startDate,
                );

                return (
                  <li key={note.id}>
                    <button
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => {
                        setErrorMessage(null);
                        setSelectedId(note.id);
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                        alreadyAdded
                          ? "cursor-not-allowed border-slate-200 bg-slate-100/60 opacity-60 dark:border-slate-800 dark:bg-slate-950/40"
                          : selected
                            ? "border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/50 dark:border-emerald-500 dark:bg-emerald-950/35"
                            : "border-slate-200 bg-slate-50/70 hover:border-sky-300 hover:bg-sky-50/40 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-sky-700 dark:hover:bg-slate-900"
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span
                          className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${style.dotClass}`}
                          style={
                            note.color
                              ? { backgroundColor: note.color }
                              : undefined
                          }
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                            {note.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {formatVietnameseDate(note.startDate)} ·{" "}
                            {remaining.label}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {alreadyAdded ? (
                          <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            Đang đếm ngược
                          </span>
                        ) : selected ? (
                          <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-medium text-white">
                            Đã chọn
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            Chọn
                          </span>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-1 text-xs text-slate-600 dark:text-slate-400">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  ← Trước
                </button>
                <span>
                  Trang {safePage}/{totalPages} ({notes.length} ghi chú)
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Sau →
                </button>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={!selectedNote || loading || submitting}
            onClick={() => void handleConfirm()}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            {submitting ? "Đang lưu..." : "OK"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
