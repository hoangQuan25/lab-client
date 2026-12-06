"use client";

import { useState } from "react";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import {
  CATEGORY_STYLES,
  formatVietnameseDate,
  getTodayIsoDate,
} from "@/features/hub/calendar-constants";
import { CountdownPickerModal } from "@/features/hub/countdown-picker-modal";
import {
  formatCountdownRemaining,
  MAX_COUNTDOWNS,
  type AddCountdownResult,
} from "@/features/hub/countdown-utils";
import { useToast } from "@/hooks/use-toast";
import type { CalendarNote } from "@/types";

interface CountdownWidgetProps {
  countdowns: CalendarNote[];
  loading?: boolean;
  onAddCountdown: (note: CalendarNote) => Promise<AddCountdownResult>;
  onRemoveCountdown: (noteId: number) => Promise<void>;
}

export function CountdownWidget({
  countdowns,
  loading = false,
  onAddCountdown,
  onRemoveCountdown,
}: CountdownWidgetProps) {
  const { showToast } = useToast();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<CalendarNote | null>(null);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const todayIso = getTodayIsoDate();

  function handleOpenPicker() {
    if (countdowns.length >= MAX_COUNTDOWNS) {
      showToast({
        type: "error",
        message: `Đã đạt tối đa ${MAX_COUNTDOWNS} bộ đếm ngược. Hãy xóa bớt trước khi thêm mới.`,
      });
      return;
    }
    setPickerOpen(true);
  }

  async function handleConfirmPicker(
    note: CalendarNote,
  ): Promise<AddCountdownResult> {
    const result = await onAddCountdown(note);
    if (result.ok) {
      showToast({
        type: "success",
        message: `Đã thêm bộ đếm ngược "${note.title}".`,
      });
    }
    return result;
  }

  async function handleRemove(item: CalendarNote) {
    setRemovingId(item.id);
    try {
      await onRemoveCountdown(item.id);
      showToast({
        type: "info",
        message: `Đã xóa bộ đếm ngược "${item.title}".`,
      });
    } catch (err) {
      showToast({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Không thể xóa bộ đếm ngược.",
      });
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className="rounded-2xl border border-sky-200/80 bg-white/85 p-4 shadow-sm backdrop-blur sm:p-5 dark:border-slate-800 dark:bg-slate-900/75">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Đếm ngược
          </h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {countdowns.length}/{MAX_COUNTDOWNS}
          </span>
        </div>

        <button
          type="button"
          onClick={handleOpenPicker}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
        >
          + Thêm bộ đếm ngược
        </button>
      </div>

      {loading && countdowns.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Đang tải bộ đếm ngược...
        </div>
      ) : countdowns.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Chưa có bộ đếm ngược nào. Bạn có thể bấm{" "}
          <strong>+ Thêm bộ đếm ngược</strong> ở trên hoặc chọn trực tiếp từ
          ghi chú trong ngày trên lịch.
        </div>
      ) : (
        <div className="flex gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0 lg:grid-cols-1">
          {countdowns.map((item) => {
            const style = CATEGORY_STYLES[item.category];
            const remaining = formatCountdownRemaining(
              todayIso,
              item.startDate,
            );

            return (
              <div
                key={item.id}
                className="flex min-w-52 shrink-0 flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/75 p-3 sm:min-w-0 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
                      remaining.isToday
                        ? "bg-amber-500/20 text-amber-700 dark:bg-amber-500/25 dark:text-amber-300"
                        : "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                    }`}
                  >
                    {remaining.label}
                  </span>

                  <button
                    type="button"
                    disabled={removingId === item.id}
                    onClick={() => setConfirmTarget(item)}
                    className="rounded p-1 text-xs text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                    title="Xóa bộ đếm ngược"
                    aria-label={`Xóa bộ đếm ngược ${item.title}`}
                  >
                    ✕
                  </button>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-block h-2 w-2 shrink-0 rounded-full ${style.dotClass}`}
                      style={
                        item.color
                          ? { backgroundColor: item.color }
                          : undefined
                      }
                    />
                    <p
                      className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100"
                      title={item.title}
                    >
                      {item.title}
                    </p>
                  </div>
                  <p className="mt-0.5 pl-3.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {formatVietnameseDate(item.startDate)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CountdownPickerModal
        open={pickerOpen}
        existingNoteIds={countdowns.map((c) => c.id)}
        onClose={() => setPickerOpen(false)}
        onConfirm={handleConfirmPicker}
      />

      <ConfirmModal
        open={confirmTarget !== null}
        title="Xác nhận xóa bộ đếm ngược"
        description={
          confirmTarget ? (
            <>
              Bạn có chắc muốn xóa bộ đếm ngược{" "}
              <strong className="text-slate-900 dark:text-slate-100">
                &ldquo;{confirmTarget.title}&rdquo;
              </strong>{" "}
              ({formatVietnameseDate(confirmTarget.startDate)}) không? Ghi chú
              trên lịch vẫn sẽ được giữ nguyên.
            </>
          ) : null
        }
        confirmLabel="Xóa đếm ngược"
        confirming={
          confirmTarget !== null && removingId === confirmTarget.id
        }
        onCancel={() => setConfirmTarget(null)}
        onConfirm={async () => {
          if (!confirmTarget) return;
          await handleRemove(confirmTarget);
          setConfirmTarget(null);
        }}
      />
    </section>
  );
}
