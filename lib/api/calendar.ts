import { apiFetch } from "@/lib/api/client";
import {
  mockCreateCalendarNote,
  mockDeleteCalendarNote,
  mockListCalendarNotes,
  mockUpdateCalendarNote,
} from "@/lib/api/mock-hub";
import { env } from "@/lib/config/env";
import type {
  CalendarNote,
  CreateCalendarNoteRequest,
  UpdateCalendarNoteRequest,
} from "@/types";

export async function listCalendarNotes(
  year: number,
  month?: number,
  signal?: AbortSignal,
): Promise<CalendarNote[]> {
  if (env.authMode === "mock") {
    return mockListCalendarNotes(year, month);
  }

  const query = new URLSearchParams({ year: String(year) });
  if (month !== undefined) {
    query.set("month", String(month));
  }

  return apiFetch<CalendarNote[]>(`/api/v1/calendar/notes?${query.toString()}`, {
    method: "GET",
    signal,
  });
}

export async function createCalendarNote(
  payload: CreateCalendarNoteRequest,
): Promise<CalendarNote> {
  if (env.authMode === "mock") {
    return mockCreateCalendarNote(payload);
  }

  return apiFetch<CalendarNote>("/api/v1/calendar/notes", {
    method: "POST",
    body: payload,
  });
}

export async function updateCalendarNote(
  id: number,
  payload: UpdateCalendarNoteRequest,
): Promise<CalendarNote> {
  if (env.authMode === "mock") {
    return mockUpdateCalendarNote(id, payload);
  }

  return apiFetch<CalendarNote>(`/api/v1/calendar/notes/${id}`, {
    method: "PUT",
    body: payload,
  });
}

export async function deleteCalendarNote(id: number): Promise<void> {
  if (env.authMode === "mock") {
    return mockDeleteCalendarNote(id);
  }

  await apiFetch<void>(`/api/v1/calendar/notes/${id}`, {
    method: "DELETE",
  });
}
