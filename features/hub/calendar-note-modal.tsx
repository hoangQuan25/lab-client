"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import {
  CALENDAR_CATEGORY_ORDER,
  CATEGORY_STYLES,
  formatVietnameseDate,
  MAX_NOTES_PER_DAY,
  noteCoversDate,
} from "@/features/hub/calendar-constants";
import {
  CALENDAR_DESCRIPTION_MAX_LENGTH,
  CALENDAR_TITLE_MAX_LENGTH,
  validateCalendarForm,
  type CalendarFormValues,
  type CalendarValidationErrors,
} from "@/lib/validation/calendar";
import type { AddCountdownResult } from "@/features/hub/countdown-utils";
import { ApiError, type CalendarCategory, type CalendarNote } from "@/types";

type ModalMode = "list" | "create" | "edit";

interface CalendarNoteModalProps {
  open: boolean;
  selectedDate: string | null;
  dayNotes: CalendarNote[];
  allLoadedNotes: CalendarNote[];
  countdownNoteIds?: number[];
  onClose: () => void;
  onCreate: (values: CalendarFormValues) => Promise<void>;
  onUpdate: (id: number, values: CalendarFormValues) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onAddCountdown?: (note: CalendarNote) => Promise<AddCountdownResult>;
}

function emptyForm(dateIso: string): CalendarFormValues {
  return {
    title: "",
    description: "",
    startDate: dateIso,
    endDate: "",
    category: "PERSONAL",
    color: "",
  };
}

function formFromNote(note: CalendarNote): CalendarFormValues {
  return {
    title: note.title,
    description: note.description ?? "",
    startDate: note.startDate,
    endDate: note.endDate ?? "",
    category: note.category,
    color: note.color ?? "",
  };
}

export function CalendarNoteModal({
  open,
  selectedDate,
  dayNotes,
  allLoadedNotes,
  countdownNoteIds = [],
  onClose,
  onCreate,
  onUpdate,
  onDelete,
  onAddCountdown,
}: CalendarNoteModalProps) {
  const defaultDate = selectedDate ?? new Date().toISOString().slice(0, 10);

  // Empty day opens directly in create mode; day with notes opens in list mode.
  const [mode, setMode] = useState<ModalMode>(() =>
    dayNotes.length === 0 ? "create" : "list",
  );
  const [editingNote, setEditingNote] = useState<CalendarNote | null>(null);
  const [values, setValues] = useState<CalendarFormValues>(() =>
    emptyForm(defaultDate),
  );
  const [errors, setErrors] = useState<CalendarValidationErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteNote, setConfirmDeleteNote] =
    useState<CalendarNote | null>(null);
  const [countdownAddingId, setCountdownAddingId] = useState<number | null>(null);

  const effectiveMode: ModalMode =
    dayNotes.length === 0 && mode === "list" ? "create" : mode;

  const fullDateInRange = useMemo(() => {
    if (effectiveMode === "list" || !values.startDate) return null;
    const effectiveEnd =
      values.endDate && values.endDate >= values.startDate
        ? values.endDate
        : values.startDate;

    const others = allLoadedNotes.filter((n) =>
      editingNote ? n.id !== editingNote.id : true,
    );

    const startMs = Date.parse(`${values.startDate}T00:00:00Z`);
    const endMs = Date.parse(`${effectiveEnd}T00:00:00Z`);
    if (Number.isNaN(startMs) || Number.isNaN(endMs)) return null;

    const maxDays = Math.min(370, Math.floor((endMs - startMs) / 86400000) + 1);
    for (let i = 0; i < maxDays; i++) {
      const dateIso = new Date(startMs + i * 86400000)
        .toISOString()
        .slice(0, 10);
      const count = others.filter((n) => noteCoversDate(n, dateIso)).length;
      if (count >= MAX_NOTES_PER_DAY) {
        return dateIso;
      }
    }
    return null;
  }, [
    allLoadedNotes,
    editingNote,
    effectiveMode,
    values.startDate,
    values.endDate,
  ]);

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

  if (!open || typeof document === "undefined") {
    return null;
  }

  function handleStartCreate() {
    setEditingNote(null);
    setValues(emptyForm(defaultDate));
    setErrors({});
    setServerError(null);
    setMode("create");
  }

  function handleStartEdit(note: CalendarNote) {
    setEditingNote(note);
    setValues(formFromNote(note));
    setErrors({});
    setServerError(null);
    setMode("edit");
  }

  function handleBackToList() {
    setEditingNote(null);
    setErrors({});
    setServerError(null);
    setMode("list");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    if (fullDateInRange) {
      setServerError(
        `Ngày ${formatVietnameseDate(fullDateInRange)} đã đủ ${MAX_NOTES_PER_DAY}/${MAX_NOTES_PER_DAY} ghi chú. Hãy chọn ngày khác hoặc sửa/xóa ghi chú hiện có.`,
      );
      return;
    }

    const validation = validateCalendarForm(values);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    try {
      if (effectiveMode === "edit" && editingNote) {
        await onUpdate(editingNote.id, values);
      } else {
        await onCreate(values);
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          setErrors({
            title: err.fieldErrors.title,
            description: err.fieldErrors.description,
            startDate: err.fieldErrors.startDate,
            endDate: err.fieldErrors.endDate,
            color: err.fieldErrors.color,
          });
        }
        setServerError(err.message);
      } else {
        setServerError(
          err instanceof Error ? err.message : "Không thể lưu ghi chú lịch.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    setServerError(null);
    try {
      await onDelete(id);
      if (editingNote?.id === id) {
        setEditingNote(null);
      }
      if (dayNotes.length <= 1) {
        setValues(emptyForm(defaultDate));
        setMode("create");
      }
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Không thể xóa ghi chú.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  const headerDateLabel = formatVietnameseDate(defaultDate);
  const modalTitle =
    effectiveMode === "edit" && editingNote
      ? `Chỉnh sửa ghi chú "${editingNote.title}"`
      : effectiveMode === "create"
        ? `Thêm ghi chú · ${headerDateLabel}`
        : `Chi tiết ngày ${headerDateLabel}`;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calendar-modal-title"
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
              id="calendar-modal-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-50"
            >
              {modalTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dayNotes.length > 0
                ? `${dayNotes.length}/${MAX_NOTES_PER_DAY} ghi chú trong ngày này`
                : "Đánh dấu cột mốc, ngày nghỉ hoặc lịch trình quan trọng (tối đa 4/ngày)"}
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

        {effectiveMode === "list" && (
          <div className="space-y-3">
            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
              >
                {serverError}
              </div>
            )}

            <ul className="space-y-2">
              {dayNotes.map((note) => {
                const style = CATEGORY_STYLES[note.category];
                return (
                  <li
                    key={note.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${style.dotClass}`}
                          style={
                            note.color ? { backgroundColor: note.color } : undefined
                          }
                        />
                        <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                          {note.title}
                        </span>
                        <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium opacity-80">
                          {style.shortLabel}
                        </span>
                      </div>
                      {note.endDate && (
                        <p className="mt-0.5 pl-4 text-[11px] text-slate-500 dark:text-slate-400">
                          {formatVietnameseDate(note.startDate)} →{" "}
                          {formatVietnameseDate(note.endDate)}
                        </p>
                      )}
                      {note.description && (
                        <p className="mt-1 pl-4 text-[11px] text-slate-600 dark:text-slate-300">
                          {note.description}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {onAddCountdown &&
                        (countdownNoteIds.includes(note.id) ? (
                          <span className="rounded-md bg-emerald-500/15 px-2 py-1 text-[10px] font-medium text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                            Đang đếm ngược
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={countdownAddingId === note.id}
                            onClick={async () => {
                              setCountdownAddingId(note.id);
                              try {
                                const res = await onAddCountdown(note);
                                if (!res.ok) {
                                  setServerError(res.error);
                                } else {
                                  setServerError(null);
                                }
                              } finally {
                                setCountdownAddingId(null);
                              }
                            }}
                            className="rounded-md px-2 py-1 text-[11px] font-medium text-emerald-600 transition hover:bg-emerald-50 disabled:opacity-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
                          >
                            {countdownAddingId === note.id
                              ? "..."
                              : "Thêm đếm ngược"}
                          </button>
                        ))}
                      <button
                        type="button"
                        onClick={() => handleStartEdit(note)}
                        className="rounded-md px-2 py-1 text-[11px] font-medium text-blue-600 transition hover:bg-blue-50 dark:text-sky-400 dark:hover:bg-sky-950"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === note.id}
                        onClick={() => setConfirmDeleteNote(note)}
                        className="rounded-md px-2 py-1 text-[11px] font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950"
                      >
                        {deletingId === note.id ? "..." : "Xóa"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            {dayNotes.length < MAX_NOTES_PER_DAY ? (
              <button
                type="button"
                onClick={handleStartCreate}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-emerald-400/70 bg-emerald-50/40 px-4 py-3 text-xs font-medium text-emerald-700 transition hover:border-emerald-500 hover:bg-emerald-50 dark:border-emerald-700/70 dark:bg-emerald-950/20 dark:text-emerald-300 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40"
              >
                <span className="text-base leading-none">+</span>
                <span>Thêm ghi chú mới</span>
              </button>
            ) : (
              <div
                role="status"
                className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
              >
                Ngày này đã đạt tối đa {MAX_NOTES_PER_DAY} ghi chú. Hãy sửa hoặc
                xóa bớt ghi chú hiện có nếu muốn thêm mới.
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Đóng
              </button>
            </div>
          </div>
        )}

        {effectiveMode !== "list" && (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
            {dayNotes.length > 0 && (
              <button
                type="button"
                onClick={handleBackToList}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-sky-400"
              >
                ← Quay lại danh sách ({dayNotes.length}/{MAX_NOTES_PER_DAY})
              </button>
            )}

            {fullDateInRange && !serverError && (
              <div
                role="alert"
                className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
              >
                Ngày {formatVietnameseDate(fullDateInRange)} đã đạt giới hạn tối
                đa {MAX_NOTES_PER_DAY} ghi chú. Hãy chọn ngày khác hoặc sửa/xóa
                ghi chú hiện có.
              </div>
            )}

            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
              >
                {serverError}
              </div>
            )}

            <div>
              <label
                htmlFor="note-title"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Tiêu đề <span className="text-red-500">*</span>
              </label>
              <input
                id="note-title"
                type="text"
                maxLength={CALENDAR_TITLE_MAX_LENGTH}
                value={values.title}
                onChange={(e) => {
                  setValues((prev) => ({ ...prev, title: e.target.value }));
                  setErrors((prev) => ({ ...prev, title: undefined }));
                }}
                placeholder="Ví dụ: Tết Dương lịch, Bay về Việt Nam..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
              />
              {errors.title && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.title}
                </p>
              )}
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Phân loại <span className="text-red-500">*</span>
              </span>
              <div className="grid grid-cols-2 gap-2">
                {CALENDAR_CATEGORY_ORDER.map((cat: CalendarCategory) => {
                  const style = CATEGORY_STYLES[cat];
                  const active = values.category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setValues((prev) => ({ ...prev, category: cat }))
                      }
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition ${
                        active
                          ? "border-blue-500 bg-sky-50 text-slate-900 ring-1 ring-blue-500/40 dark:border-emerald-400 dark:bg-emerald-950/40 dark:text-slate-50"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${style.dotClass}`}
                      />
                      <span className="truncate">{style.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="note-start-date"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Từ ngày <span className="text-red-500">*</span>
                </label>
                <input
                  id="note-start-date"
                  type="date"
                  value={values.startDate}
                  onChange={(e) => {
                    setValues((prev) => ({
                      ...prev,
                      startDate: e.target.value,
                    }));
                    setErrors((prev) => ({ ...prev, startDate: undefined }));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {errors.startDate && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.startDate}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="note-end-date"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Đến ngày (tuỳ chọn)
                </label>
                <input
                  id="note-end-date"
                  type="date"
                  min={values.startDate || undefined}
                  value={values.endDate}
                  onChange={(e) => {
                    setValues((prev) => ({ ...prev, endDate: e.target.value }));
                    setErrors((prev) => ({ ...prev, endDate: undefined }));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {errors.endDate && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.endDate}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
              <div>
                <label
                  htmlFor="note-description"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Mô tả chi tiết
                </label>
                <textarea
                  id="note-description"
                  rows={2}
                  maxLength={CALENDAR_DESCRIPTION_MAX_LENGTH}
                  value={values.description}
                  onChange={(e) =>
                    setValues((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Ghi chú thêm (giờ bay, địa điểm, nhắc nhở...)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="note-color"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Màu riêng
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="note-color"
                    type="color"
                    value={
                      /^#[0-9A-Fa-f]{6}$/.test(values.color)
                        ? values.color
                        : CATEGORY_STYLES[values.category].defaultHex
                    }
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, color: e.target.value }))
                    }
                    className="h-9 w-11 cursor-pointer rounded border border-slate-300 bg-transparent p-0.5 dark:border-slate-700"
                  />
                  {values.color && (
                    <button
                      type="button"
                      onClick={() =>
                        setValues((prev) => ({ ...prev, color: "" }))
                      }
                      className="rounded px-1.5 py-1 text-[11px] text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Dùng màu mặc định theo phân loại"
                    >
                      Reset
                    </button>
                  )}
                </div>
                {errors.color && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.color}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={dayNotes.length > 0 ? handleBackToList : onClose}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {dayNotes.length > 0 ? "Quay lại" : "Đóng"}
              </button>
              <button
                type="submit"
                disabled={submitting || Boolean(fullDateInRange)}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                {submitting
                  ? "Đang lưu..."
                  : effectiveMode === "edit"
                    ? "Cập nhật ghi chú"
                    : "Lưu ghi chú"}
              </button>
            </div>
          </form>
        )}
      </div>

      <ConfirmModal
        open={confirmDeleteNote !== null}
        title="Xác nhận xóa ghi chú"
        description={
          confirmDeleteNote ? (
            <>
              Bạn có chắc muốn xóa ghi chú{" "}
              <strong className="text-slate-900 dark:text-slate-100">
                &ldquo;{confirmDeleteNote.title}&rdquo;
              </strong>{" "}
              không? Hành động này không thể hoàn tác.
            </>
          ) : null
        }
        confirmLabel="Xóa ghi chú"
        confirming={
          confirmDeleteNote !== null && deletingId === confirmDeleteNote.id
        }
        onCancel={() => setConfirmDeleteNote(null)}
        onConfirm={async () => {
          if (!confirmDeleteNote) return;
          const targetId = confirmDeleteNote.id;
          await handleDelete(targetId);
          setConfirmDeleteNote(null);
        }}
      />
    </div>,
    document.body,
  );
}
