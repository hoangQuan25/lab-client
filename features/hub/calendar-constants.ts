import type { CalendarCategory, CalendarNote } from "@/types";

export const MAX_NOTES_PER_DAY = 4;

export interface CategoryStyle {
  label: string;
  shortLabel: string;
  pillClass: string;
  dotClass: string;
  monthCellClass: string;
  yearCellClass: string;
  defaultHex: string;
}

export const CALENDAR_CATEGORY_ORDER: CalendarCategory[] = [
  "IMPORTANT",
  "TRAVEL",
  "HOLIDAY",
  "PERSONAL",
];

export const CATEGORY_PRIORITY: Record<CalendarCategory, number> = {
  IMPORTANT: 4,
  TRAVEL: 3,
  HOLIDAY: 2,
  PERSONAL: 1,
};

export const CATEGORY_STYLES: Record<CalendarCategory, CategoryStyle> = {
  IMPORTANT: {
    label: "Quan trọng",
    shortLabel: "Quan trọng",
    pillClass:
      "border-orange-400/80 bg-orange-500/20 text-orange-800 dark:border-orange-500/50 dark:bg-orange-500/25 dark:text-orange-200",
    dotClass: "bg-orange-500",
    monthCellClass:
      "bg-orange-500/10 ring-1 ring-inset ring-orange-500/60 hover:bg-orange-500/15 dark:bg-orange-500/10 dark:ring-orange-400/50 dark:hover:bg-orange-500/15",
    yearCellClass:
      "bg-orange-500/25 text-orange-800 ring-1 ring-orange-400/60 dark:bg-orange-500/30 dark:text-orange-200",
    defaultHex: "#f97316",
  },
  TRAVEL: {
    label: "Du lịch / Bay",
    shortLabel: "Đi lại",
    pillClass:
      "border-blue-400/80 bg-blue-500/20 text-blue-800 dark:border-sky-500/50 dark:bg-sky-500/25 dark:text-sky-200",
    dotClass: "bg-sky-500",
    monthCellClass:
      "bg-sky-500/10 ring-1 ring-inset ring-sky-500/60 hover:bg-sky-500/15 dark:bg-sky-500/10 dark:ring-sky-400/50 dark:hover:bg-sky-500/15",
    yearCellClass:
      "bg-sky-500/25 text-blue-800 ring-1 ring-sky-400/60 dark:bg-sky-500/30 dark:text-sky-200",
    defaultHex: "#0ea5e9",
  },
  HOLIDAY: {
    label: "Ngày lễ / Nghỉ",
    shortLabel: "Lễ",
    pillClass:
      "border-red-400/80 bg-red-500/20 text-red-800 dark:border-red-500/50 dark:bg-red-500/25 dark:text-red-200",
    dotClass: "bg-red-500",
    monthCellClass:
      "bg-red-500/10 ring-1 ring-inset ring-red-500/60 hover:bg-red-500/15 dark:bg-red-500/10 dark:ring-red-400/50 dark:hover:bg-red-500/15",
    yearCellClass:
      "bg-red-500/25 text-red-800 ring-1 ring-red-400/60 dark:bg-red-500/30 dark:text-red-200",
    defaultHex: "#ef4444",
  },
  PERSONAL: {
    label: "Cá nhân",
    shortLabel: "Cá nhân",
    pillClass:
      "border-emerald-400/80 bg-emerald-500/20 text-emerald-800 dark:border-emerald-500/50 dark:bg-emerald-500/25 dark:text-emerald-200",
    dotClass: "bg-emerald-500",
    monthCellClass:
      "bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/60 hover:bg-emerald-500/15 dark:bg-emerald-500/10 dark:ring-emerald-400/50 dark:hover:bg-emerald-500/15",
    yearCellClass:
      "bg-emerald-500/25 text-emerald-800 ring-1 ring-emerald-400/60 dark:bg-emerald-500/30 dark:text-emerald-200",
    defaultHex: "#10b981",
  },
};

export const WEEKDAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export const MONTH_NAMES = [
  "Tháng 1",
  "Tháng 2",
  "Tháng 3",
  "Tháng 4",
  "Tháng 5",
  "Tháng 6",
  "Tháng 7",
  "Tháng 8",
  "Tháng 9",
  "Tháng 10",
  "Tháng 11",
  "Tháng 12",
];

export function sortNotesByPriority(notes: CalendarNote[]): CalendarNote[] {
  return [...notes].sort(
    (a, b) =>
      CATEGORY_PRIORITY[b.category] - CATEGORY_PRIORITY[a.category] ||
      a.id - b.id,
  );
}

export function pickPrimaryNote(notes: CalendarNote[]): CalendarNote | undefined {
  if (notes.length === 0) return undefined;
  return sortNotesByPriority(notes)[0];
}

export function formatIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  return formatIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function formatVietnameseDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
}

export function noteCoversDate(note: CalendarNote, dateIso: string): boolean {
  const end = note.endDate || note.startDate;
  return note.startDate <= dateIso && end >= dateIso;
}

export interface MonthCell {
  dateIso: string;
  day: number;
  inCurrentMonth: boolean;
}

/**
 * Builds a Monday-first calendar grid for the given year & month (1..12).
 */
export function buildMonthGrid(year: number, month: number): MonthCell[] {
  const firstDayOfMonth = new Date(year, month - 1, 1);
  // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();
  const prevMonthDays = new Date(year, month - 1, 0).getDate();

  const cells: MonthCell[] = [];

  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  for (let i = startOffset - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    cells.push({
      dateIso: formatIsoDate(prevYear, prevMonth, day),
      day,
      inCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      dateIso: formatIsoDate(year, month, day),
      day,
      inCurrentMonth: true,
    });
  }

  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const remaining = (7 - (cells.length % 7)) % 7;
  for (let day = 1; day <= remaining; day++) {
    cells.push({
      dateIso: formatIsoDate(nextYear, nextMonth, day),
      day,
      inCurrentMonth: false,
    });
  }

  return cells;
}
