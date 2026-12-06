"use client";

import { useCallback, useEffect, useState } from "react";
import { getTodayIsoDate } from "@/features/hub/calendar-constants";
import {
  addCalendarCountdown,
  listCalendarCountdowns,
  removeCalendarCountdown,
} from "@/lib/api/calendar";
import type { CalendarNote } from "@/types";

export const MAX_COUNTDOWNS = 3;

export interface CountdownRemaining {
  isToday: boolean;
  isPast: boolean;
  label: string;
}

/**
 * Formats the remaining calendar duration from todayIso to targetIso (YYYY-MM-DD).
 */
export function formatCountdownRemaining(
  todayIso: string,
  targetIso: string,
): CountdownRemaining {
  if (targetIso < todayIso) {
    return { isToday: false, isPast: true, label: "Đã qua" };
  }
  if (targetIso === todayIso) {
    return { isToday: true, isPast: false, label: "Hôm nay" };
  }

  const [y1, m1, d1] = todayIso.split("-").map(Number);
  const [y2, m2, d2] = targetIso.split("-").map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) {
    return { isToday: false, isPast: false, label: targetIso };
  }

  let years = y2 - y1;
  let months = m2 - m1;
  let days = d2 - d1;

  if (days < 0) {
    const prevMonthDays = new Date(y2, m2 - 1, 0).getDate();
    days += prevMonthDays;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} năm`);
  if (months > 0) parts.push(`${months} tháng`);
  if (days > 0) parts.push(`${days} ngày`);

  return {
    isToday: false,
    isPast: false,
    label: parts.length > 0 ? `Còn ${parts.join(" ")}` : "Hôm nay",
  };
}

export type AddCountdownResult =
  | { ok: true }
  | { ok: false; error: string };

export function useCountdowns() {
  const [countdowns, setCountdowns] = useState<CalendarNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadNonce, setReloadNonce] = useState(0);

  const reloadCountdowns = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const fetchCountdowns = async () => {
      try {
        const items = await listCalendarCountdowns(
          getTodayIsoDate(),
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setCountdowns(items);
        }
      } catch {
        // Ignore abort/network errors here; calendar widget handles auth errors
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchCountdowns();

    const intervalId = window.setInterval(() => {
      void fetchCountdowns();
    }, 60_000);
    const onFocus = () => {
      void fetchCountdowns();
    };
    window.addEventListener("focus", onFocus);

    return () => {
      controller.abort();
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onFocus);
    };
  }, [reloadNonce]);

  const addCountdown = useCallback(
    async (note: CalendarNote): Promise<AddCountdownResult> => {
      const todayIso = getTodayIsoDate();
      if (note.startDate < todayIso) {
        return {
          ok: false,
          error: "Sự kiện này đã qua, không thể thêm bộ đếm ngược.",
        };
      }

      if (countdowns.some((item) => item.id === note.id)) {
        return {
          ok: false,
          error: "Ghi chú này đã có trong danh sách đếm ngược.",
        };
      }

      if (countdowns.length >= MAX_COUNTDOWNS) {
        return {
          ok: false,
          error: `Đã đạt tối đa ${MAX_COUNTDOWNS} bộ đếm ngược. Hãy xóa bớt trước khi thêm mới.`,
        };
      }

      try {
        const updated = await addCalendarCountdown(note.id, todayIso);
        setCountdowns((prev) =>
          [...prev.filter((item) => item.id !== updated.id), updated].sort(
            (a, b) => a.startDate.localeCompare(b.startDate) || a.id - b.id,
          ),
        );
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Không thể thêm bộ đếm ngược.",
        };
      }
    },
    [countdowns],
  );

  const removeCountdown = useCallback(async (noteId: number): Promise<void> => {
    await removeCalendarCountdown(noteId);
    setCountdowns((prev) => prev.filter((item) => item.id !== noteId));
  }, []);

  return {
    countdowns,
    loading,
    addCountdown,
    removeCountdown,
    reloadCountdowns,
  };
}
