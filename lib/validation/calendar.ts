import type { CalendarCategory } from "@/types";

export const CALENDAR_TITLE_MAX_LENGTH = 255;
export const CALENDAR_DESCRIPTION_MAX_LENGTH = 2000;
const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export interface CalendarFormValues {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  category: CalendarCategory;
  color: string;
}

export interface CalendarValidationErrors {
  title?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  color?: string;
}

export function validateCalendarForm(
  values: CalendarFormValues,
): CalendarValidationErrors {
  const errors: CalendarValidationErrors = {};
  const trimmedTitle = values.title.trim();
  const trimmedDesc = values.description.trim();
  const trimmedColor = values.color.trim();

  if (!trimmedTitle) {
    errors.title = "Vui lòng nhập tiêu đề ghi chú.";
  } else if (trimmedTitle.length > CALENDAR_TITLE_MAX_LENGTH) {
    errors.title = `Tiêu đề tối đa ${CALENDAR_TITLE_MAX_LENGTH} ký tự.`;
  }

  if (trimmedDesc.length > CALENDAR_DESCRIPTION_MAX_LENGTH) {
    errors.description = `Mô tả tối đa ${CALENDAR_DESCRIPTION_MAX_LENGTH} ký tự.`;
  }

  if (!values.startDate) {
    errors.startDate = "Vui lòng chọn ngày bắt đầu.";
  }

  if (values.endDate && values.startDate && values.endDate < values.startDate) {
    errors.endDate = "Ngày kết thúc không được trước ngày bắt đầu.";
  }

  if (trimmedColor && !HEX_COLOR_PATTERN.test(trimmedColor)) {
    errors.color = "Mã màu phải có dạng hex 6 ký tự (vd: #ef4444).";
  }

  return errors;
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
