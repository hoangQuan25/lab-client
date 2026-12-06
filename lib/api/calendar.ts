import { apiFetch } from "@/lib/api/client";
import {
  mockAddCountdown,
  mockCreateCalendarNote,
  mockDeleteCalendarNote,
  mockListCalendarNotes,
  mockListCountdowns,
  mockRemoveCountdown,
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

export async function listCalendarCountdowns(
  today: string,
  signal?: AbortSignal,
): Promise<CalendarNote[]> {
  if (env.authMode === "mock") {
    return mockListCountdowns(today);
  }

  const query = new URLSearchParams({ today });
  return apiFetch<CalendarNote[]>(
    `/api/v1/calendar/notes/countdowns?${query.toString()}`,
    {
      method: "GET",
      signal,
    },
  );
}

export async function addCalendarCountdown(
  id: number,
  today: string,
): Promise<CalendarNote> {
  if (env.authMode === "mock") {
    return mockAddCountdown(id, today);
  }

  const query = new URLSearchParams({ today });
  return apiFetch<CalendarNote>(
    `/api/v1/calendar/notes/${id}/countdown?${query.toString()}`,
    {
      method: "POST",
    },
  );
}

export async function removeCalendarCountdown(id: number): Promise<void> {
  if (env.authMode === "mock") {
    return mockRemoveCountdown(id);
  }

  await apiFetch<void>(`/api/v1/calendar/notes/${id}/countdown`, {
    method: "DELETE",
  });
}
