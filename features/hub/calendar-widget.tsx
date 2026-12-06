"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  buildMonthGrid,
  CALENDAR_CATEGORY_ORDER,
  CATEGORY_STYLES,
  formatIsoDate,
  getTodayIsoDate,
  MAX_NOTES_PER_DAY,
  MONTH_NAMES,
  noteCoversDate,
  pickPrimaryNote,
  sortNotesByPriority,
  WEEKDAY_LABELS,
} from "@/features/hub/calendar-constants";
import { CalendarNoteModal } from "@/features/hub/calendar-note-modal";
import type { AddCountdownResult } from "@/features/hub/countdown-utils";
import { useToast } from "@/hooks/use-toast";
import {
  createCalendarNote,
  deleteCalendarNote,
  listCalendarNotes,
  updateCalendarNote,
} from "@/lib/api/calendar";
import type { CalendarFormValues } from "@/lib/validation/calendar";
import { ApiError, type CalendarNote } from "@/types";

type ViewMode = "month" | "year";

interface CalendarWidgetProps {
  countdownNoteIds: number[];
  onAddCountdown: (note: CalendarNote) => Promise<AddCountdownResult>;
  onNotesMutated: () => void;
}

export function CalendarWidget({
  countdownNoteIds,
  onAddCountdown,
  onNotesMutated,
}: CalendarWidgetProps) {
  const { showToast } = useToast();
  const todayIso = getTodayIsoDate();
  const now = useMemo(() => new Date(), []);

  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const [notes, setNotes] = useState<CalendarNote[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [hoveredDayInfo, setHoveredDayInfo] = useState<{
    dateIso: string;
    notes: CalendarNote[];
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setErrorMessage(null);
      try {
        const items = await listCalendarNotes(
          year,
          viewMode === "month" ? month : undefined,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setNotes(items);
        }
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
              : "Không thể tải dữ liệu lịch cá nhân.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void load();
    return () => controller.abort();
  }, [year, month, viewMode, reloadNonce]);

  const monthCells = useMemo(
    () => buildMonthGrid(year, month),
    [year, month],
  );

  const notesByDate = useMemo(() => {
    const map = new Map<string, CalendarNote[]>();
    if (viewMode === "month") {
      for (const cell of monthCells) {
        const matched = notes.filter((n) => noteCoversDate(n, cell.dateIso));
        if (matched.length > 0) {
          map.set(cell.dateIso, sortNotesByPriority(matched));
        }
      }
      return map;
    }

    for (let m = 1; m <= 12; m++) {
      const daysInMonth = new Date(year, m, 0).getDate();
      for (let d = 1; d <= daysInMonth; d++) {
        const dateIso = formatIsoDate(year, m, d);
        const matched = notes.filter((n) => noteCoversDate(n, dateIso));
        if (matched.length > 0) {
          map.set(dateIso, sortNotesByPriority(matched));
        }
      }
    }
    return map;
  }, [notes, viewMode, monthCells, year]);

  const selectedDayNotes = useMemo(() => {
    if (!selectedDate) return [];
    return sortNotesByPriority(
      notes.filter((n) => noteCoversDate(n, selectedDate)),
    );
  }, [notes, selectedDate]);

  const triggerReload = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  function handlePrev() {
    if (viewMode === "year") {
      setYear((y) => y - 1);
      return;
    }
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  }

  function handleNext() {
    if (viewMode === "year") {
      setYear((y) => y + 1);
      return;
    }
    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  }

  function handleToday() {
    const current = new Date();
    setYear(current.getFullYear());
    setMonth(current.getMonth() + 1);
  }

  function openDayModal(dateIso: string) {
    setSelectedDate(dateIso);
    setModalOpen(true);
  }

  async function handleCreate(values: CalendarFormValues) {
    await createCalendarNote({
      title: values.title.trim(),
      description: values.description.trim() || null,
      startDate: values.startDate,
      endDate: values.endDate || null,
      category: values.category,
      color: values.color.trim() || null,
    });
    showToast({ type: "success", message: "Đã thêm ghi chú lịch." });
    triggerReload();
  }

  async function handleUpdate(id: number, values: CalendarFormValues) {
    await updateCalendarNote(id, {
      title: values.title.trim(),
      description: values.description.trim(),
      startDate: values.startDate,
      endDate: values.endDate || null,
      clearEndDate: !values.endDate,
      category: values.category,
      color: values.color.trim() || null,
      clearColor: !values.color.trim(),
    });
    showToast({ type: "success", message: "Đã cập nhật ghi chú." });
    triggerReload();
    onNotesMutated();
  }

  async function handleDelete(id: number) {
    await deleteCalendarNote(id);
    showToast({ type: "info", message: "Đã xóa ghi chú." });
    triggerReload();
    onNotesMutated();
  }

  async function handleAddCountdownFromModal(note: CalendarNote) {
    const result = await onAddCountdown(note);
    if (result.ok) {
      showToast({
        type: "success",
        message: `Đã thêm bộ đếm ngược "${note.title}".`,
      });
    } else {
      showToast({ type: "error", message: result.error });
    }
    return result;
  }

  return (
    <div className="flex flex-col rounded-2xl border border-sky-200/80 bg-white/85 p-4 shadow-sm backdrop-blur sm:p-5 dark:border-slate-800 dark:bg-slate-900/75">
      {/* Calendar Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleToday}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-white hover:text-emerald-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200 dark:hover:border-emerald-700 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
          >
            Hôm nay
          </button>

          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950/70">
            <button
              type="button"
              onClick={handlePrev}
              className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-white hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-sky-300"
              aria-label={viewMode === "month" ? "Tháng trước" : "Năm trước"}
              title={viewMode === "month" ? "Tháng trước" : "Năm trước"}
            >
              ‹
            </button>
            <h2 className="min-w-32 px-2 text-center text-base font-semibold tracking-tight text-slate-900 sm:text-lg dark:text-slate-50">
              {viewMode === "month"
                ? `${MONTH_NAMES[month - 1]}, ${year}`
                : `Năm ${year}`}
            </h2>
            <button
              type="button"
              onClick={handleNext}
              className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-white hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-sky-300"
              aria-label={viewMode === "month" ? "Tháng sau" : "Năm sau"}
              title={viewMode === "month" ? "Tháng sau" : "Năm sau"}
            >
              ›
            </button>
          </div>

          {loading && (
            <span className="text-xs text-sky-600 dark:text-sky-400">
              Đang tải...
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs dark:border-slate-800 dark:bg-slate-950/70">
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={`rounded-md px-3 py-1 font-medium transition ${
                viewMode === "month"
                  ? "bg-blue-600 text-white shadow-xs dark:bg-sky-600"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              Tháng
            </button>
            <button
              type="button"
              onClick={() => setViewMode("year")}
              className={`rounded-md px-3 py-1 font-medium transition ${
                viewMode === "year"
                  ? "bg-blue-600 text-white shadow-xs dark:bg-sky-600"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              Năm
            </button>
          </div>

          <button
            type="button"
            onClick={() => openDayModal(todayIso)}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            + Thêm ghi chú
          </button>
        </div>
      </div>

      {/* Category Legend */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          {CALENDAR_CATEGORY_ORDER.map((cat) => {
            const style = CATEGORY_STYLES[cat];
            return (
              <span key={cat} className="inline-flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${style.dotClass}`} />
                <span>{style.label}</span>
              </span>
            );
          })}
        </div>
        <span className="text-slate-400 dark:text-slate-500">
          {notes.length} cột mốc {viewMode === "month" ? "trong tháng" : "trong năm"}
        </span>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
        >
          {errorMessage}
        </div>
      )}

      {/* Month View */}
      {viewMode === "month" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/90 text-center text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
            {WEEKDAY_LABELS.map((label, idx) => (
              <div
                key={label}
                className={`py-2 ${
                  idx >= 5 ? "text-red-500 dark:text-red-400" : ""
                }`}
              >
                {label}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 dark:divide-slate-800">
            {monthCells.map((cell, index) => {
              const dayNotes = notesByDate.get(cell.dateIso) ?? [];
              const primary = pickPrimaryNote(dayNotes);
              const primaryStyle = primary
                ? CATEGORY_STYLES[primary.category]
                : null;
              const hasHoliday = dayNotes.some((n) => n.category === "HOLIDAY");
              const isToday = cell.dateIso === todayIso;
              const isWeekend = index % 7 >= 5;
              const visibleNotes = dayNotes.slice(0, MAX_NOTES_PER_DAY);
              const overflowCount = dayNotes.length - visibleNotes.length;

              const cellCustomStyle =
                primary?.color
                  ? {
                      backgroundColor: `${primary.color}1a`,
                      boxShadow: `inset 0 0 0 1px ${primary.color}99`,
                    }
                  : undefined;

              return (
                <div
                  key={cell.dateIso}
                  onClick={() => openDayModal(cell.dateIso)}
                  style={cellCustomStyle}
                  className={`group min-h-28 cursor-pointer p-1.5 transition-colors sm:min-h-33 ${
                    !cell.inCurrentMonth
                      ? "bg-slate-50/60 opacity-45 hover:opacity-75 dark:bg-slate-950/40"
                      : primary && !primary.color && primaryStyle
                        ? primaryStyle.monthCellClass
                        : "bg-white/70 hover:bg-sky-50/60 dark:bg-slate-900/40 dark:hover:bg-slate-800/60"
                  } ${
                    isToday
                      ? "ring-2 ring-inset ring-blue-500/90 dark:ring-sky-400/90"
                      : isWeekend && !primary
                        ? "ring-1 ring-inset ring-red-500/45 dark:ring-red-400/40"
                        : ""
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                        isToday
                          ? "bg-blue-600 text-white dark:bg-sky-500"
                          : hasHoliday || isWeekend
                            ? "text-red-600 dark:text-red-400"
                            : "text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {cell.day}
                    </span>
                    <span className="text-[10px] font-medium text-emerald-600 opacity-0 transition-opacity group-hover:opacity-100 dark:text-emerald-400">
                      {dayNotes.length < MAX_NOTES_PER_DAY ? "+" : "✎"}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    {visibleNotes.map((note) => {
                      const style = CATEGORY_STYLES[note.category];
                      const isMultiDay = Boolean(
                        note.endDate && note.endDate !== note.startDate,
                      );
                      return (
                        <div
                          key={note.id}
                          style={
                            note.color
                              ? {
                                  borderColor: note.color,
                                  backgroundColor: `${note.color}28`,
                                }
                              : undefined
                          }
                          className={`flex w-full items-center gap-1 truncate rounded-sm border px-1.5 py-0.5 text-left text-[11px] font-medium ${
                            note.color
                              ? "text-slate-900 dark:text-slate-100"
                              : style.pillClass
                          }`}
                          title={note.title}
                        >
                          {isMultiDay && (
                            <span className="shrink-0 opacity-75">↔</span>
                          )}
                          <span className="truncate">{note.title}</span>
                        </div>
                      );
                    })}
                    {overflowCount > 0 && (
                      <div className="px-1 text-[10px] font-medium text-blue-600 dark:text-sky-400">
                        +{overflowCount} khác
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Year View */}
      {viewMode === "year" && (
        <div
          className="space-y-3"
          onMouseLeave={() => setHoveredDayInfo(null)}
        >
          <div className="flex h-9 items-center gap-2 overflow-x-auto whitespace-nowrap rounded-xl border border-sky-200/80 bg-sky-50/60 px-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
            {hoveredDayInfo ? (
              <>
                <span className="shrink-0 font-semibold text-blue-700 dark:text-sky-300">
                  {hoveredDayInfo.dateIso.split("-").reverse().join("/")}:
                </span>
                {hoveredDayInfo.notes.map((n) => (
                  <span
                    key={n.id}
                    className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium ${CATEGORY_STYLES[n.category].pillClass}`}
                  >
                    {n.title}
                  </span>
                ))}
              </>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">
                Di chuột vào ngày được đánh dấu để xem nhanh ghi chú, hoặc bấm vào ngày để thêm / sửa.
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => {
              const cells = buildMonthGrid(year, m);
              return (
                <div
                  key={m}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMonth(m);
                      setViewMode("month");
                    }}
                    className="mb-2 flex w-full items-center justify-between text-left text-xs font-semibold text-slate-800 transition hover:text-blue-600 dark:text-slate-200 dark:hover:text-sky-300"
                  >
                    <span>{MONTH_NAMES[m - 1]}</span>
                    <span className="text-[10px] font-normal text-slate-400">
                      Xem tháng ›
                    </span>
                  </button>

                  <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-medium text-slate-400">
                    {WEEKDAY_LABELS.map((w, idx) => (
                      <span
                        key={w}
                        className={
                          idx >= 5 ? "text-red-500 dark:text-red-400" : ""
                        }
                      >
                        {w}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-0.5 text-center text-[11px]">
                    {cells.map((cell, index) => {
                      if (!cell.inCurrentMonth) {
                        return <span key={cell.dateIso} className="h-6" />;
                      }

                      const dayNotes = notesByDate.get(cell.dateIso) ?? [];
                      const primary = pickPrimaryNote(dayNotes);
                      const isToday = cell.dateIso === todayIso;
                      const isWeekend = index % 7 >= 5;
                      const style = primary
                        ? CATEGORY_STYLES[primary.category]
                        : null;

                      return (
                        <button
                          key={cell.dateIso}
                          type="button"
                          onClick={() => openDayModal(cell.dateIso)}
                          onMouseEnter={() =>
                            dayNotes.length > 0
                              ? setHoveredDayInfo({
                                  dateIso: cell.dateIso,
                                  notes: dayNotes,
                                })
                              : setHoveredDayInfo(null)
                          }
                          title={
                            dayNotes.length > 0
                              ? dayNotes.map((n) => n.title).join(" · ")
                              : undefined
                          }
                          style={
                            primary?.color
                              ? {
                                  backgroundColor: `${primary.color}33`,
                                  boxShadow: `inset 0 0 0 1px ${primary.color}`,
                                }
                              : undefined
                          }
                          className={`relative flex h-6 items-center justify-center rounded font-medium transition hover:bg-sky-100 dark:hover:bg-slate-800 ${
                            isToday
                              ? "bg-blue-600 font-bold text-white dark:bg-sky-500"
                              : primary && !primary.color && style
                                ? style.yearCellClass
                                : isWeekend
                                  ? "text-red-600 dark:text-red-400"
                                  : "text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {cell.day}
                          {dayNotes.length > 1 && !isToday && (
                            <span className="absolute right-0.5 top-0.5 h-1 w-1 rounded-full bg-current opacity-80" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {modalOpen && (
        <CalendarNoteModal
          key={selectedDate ?? "none"}
          open={modalOpen}
          selectedDate={selectedDate}
          dayNotes={selectedDayNotes}
          allLoadedNotes={notes}
          countdownNoteIds={countdownNoteIds}
          onClose={() => setModalOpen(false)}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onAddCountdown={handleAddCountdownFromModal}
        />
      )}
    </div>
  );
}
