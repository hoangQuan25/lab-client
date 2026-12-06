export type CalendarCategory = "HOLIDAY" | "TRAVEL" | "IMPORTANT" | "PERSONAL";

export interface CalendarNote {
  id: number;
  title: string;
  description: string | null;
  startDate: string; // YYYY-MM-DD
  endDate: string | null; // YYYY-MM-DD
  category: CalendarCategory;
  color: string | null;
  isCountdown: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCalendarNoteRequest {
  title: string;
  description?: string | null;
  startDate: string;
  endDate?: string | null;
  category: CalendarCategory;
  color?: string | null;
}

export interface UpdateCalendarNoteRequest {
  title?: string;
  description?: string | null;
  startDate?: string;
  endDate?: string | null;
  clearEndDate?: boolean;
  category?: CalendarCategory;
  color?: string | null;
  clearColor?: boolean;
}
