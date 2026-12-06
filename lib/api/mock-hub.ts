import { ApiError, type CalendarNote, type CreateCalendarNoteRequest, type NewsFeedResponse, type UpdateCalendarNoteRequest, type WeatherResponse } from "@/types";

const MOCK_NOTES_STORAGE_KEY = "personal_life_hub.mock_calendar_notes";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readNotes(): CalendarNote[] {
  if (!isBrowser()) {
    return [];
  }
  const raw = window.localStorage.getItem(MOCK_NOTES_STORAGE_KEY);
  if (!raw) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const seed: CalendarNote[] = [
      {
        id: 1,
        title: "Ngày lễ mẫu",
        description: "Ghi chú mẫu cho chế độ Mock Local",
        startDate: `${yyyy}-${mm}-01`,
        endDate: null,
        category: "HOLIDAY",
        color: null,
        createdAt: today.toISOString(),
        updatedAt: today.toISOString(),
      },
      {
        id: 2,
        title: "Chuyến đi cuối tuần",
        description: "Ví dụ sự kiện nhiều ngày",
        startDate: `${yyyy}-${mm}-14`,
        endDate: `${yyyy}-${mm}-16`,
        category: "TRAVEL",
        color: null,
        createdAt: today.toISOString(),
        updatedAt: today.toISOString(),
      },
    ];
    writeNotes(seed);
    return seed;
  }
  try {
    const parsed = JSON.parse(raw) as CalendarNote[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeNotes(notes: CalendarNote[]): void {
  if (!isBrowser()) {
    return;
  }
  window.localStorage.setItem(MOCK_NOTES_STORAGE_KEY, JSON.stringify(notes));
}

function assertMaxNotesPerDay(
  existing: CalendarNote[],
  startDate: string,
  endDate: string | null,
  excludeId?: number,
): void {
  const effectiveEnd = endDate || startDate;
  const events: Array<{ date: string; delta: number }> = [];

  for (const item of existing) {
    if (excludeId !== undefined && item.id === excludeId) {
      continue;
    }
    const itemEnd = item.endDate || item.startDate;
    if (item.startDate > effectiveEnd || itemEnd < startDate) {
      continue;
    }
    const overlapStart = item.startDate < startDate ? startDate : item.startDate;
    const overlapEnd = itemEnd > effectiveEnd ? effectiveEnd : itemEnd;
    const nextDay = new Date(`${overlapEnd}T00:00:00Z`);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    events.push({ date: overlapStart, delta: 1 });
    events.push({ date: nextDay.toISOString().slice(0, 10), delta: -1 });
  }

  events.sort(
    (a, b) => a.date.localeCompare(b.date) || a.delta - b.delta,
  );
  let active = 0;
  for (const ev of events) {
    active += ev.delta;
    if (active >= 4) {
      throw new ApiError({
        status: 400,
        error: "Bad Request",
        message: "Mỗi ngày chỉ được phép có tối đa 4 ghi chú",
        timestamp: new Date().toISOString(),
        fieldErrors: null,
      });
    }
  }
}

export async function mockListCalendarNotes(
  year: number,
  month?: number,
): Promise<CalendarNote[]> {
  const pad = (value: number) => String(value).padStart(2, "0");
  const rangeStart = month ? `${year}-${pad(month)}-01` : `${year}-01-01`;
  const lastDay = month ? new Date(year, month, 0).getDate() : 31;
  const rangeEnd = month
    ? `${year}-${pad(month)}-${pad(lastDay)}`
    : `${year}-12-31`;

  return readNotes()
    .filter((note) => {
      const end = note.endDate || note.startDate;
      return note.startDate <= rangeEnd && end >= rangeStart;
    })
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.id - b.id);
}

export async function mockCreateCalendarNote(
  payload: CreateCalendarNoteRequest,
): Promise<CalendarNote> {
  const existing = readNotes();
  const nextId =
    existing.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;
  const now = new Date().toISOString();
  const endDate =
    payload.endDate && payload.endDate !== payload.startDate
      ? payload.endDate
      : null;

  assertMaxNotesPerDay(existing, payload.startDate, endDate);

  const created: CalendarNote = {
    id: nextId,
    title: payload.title.trim(),
    description: payload.description?.trim() || null,
    startDate: payload.startDate,
    endDate,
    category: payload.category,
    color: payload.color?.trim() || null,
    createdAt: now,
    updatedAt: now,
  };
  writeNotes([...existing, created]);
  return created;
}

export async function mockUpdateCalendarNote(
  id: number,
  payload: UpdateCalendarNoteRequest,
): Promise<CalendarNote> {
  const existing = readNotes();
  const index = existing.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new ApiError({
      status: 404,
      error: "Not Found",
      message: "Calendar note not found",
      timestamp: new Date().toISOString(),
      fieldErrors: null,
    });
  }

  const current = existing[index];
  const nextStart = payload.startDate ?? current.startDate;
  const rawEnd = payload.clearEndDate
    ? null
    : payload.endDate !== undefined
      ? payload.endDate
      : current.endDate;
  const nextEnd = rawEnd && rawEnd !== nextStart ? rawEnd : null;

  assertMaxNotesPerDay(existing, nextStart, nextEnd, id);

  const updated: CalendarNote = {
    ...current,
    title: payload.title !== undefined ? payload.title.trim() : current.title,
    description:
      payload.description !== undefined
        ? payload.description?.trim() || null
        : current.description,
    startDate: nextStart,
    endDate: nextEnd,
    category: payload.category ?? current.category,
    color: payload.clearColor
      ? null
      : payload.color !== undefined
        ? payload.color?.trim() || null
        : current.color,
    updatedAt: new Date().toISOString(),
  };

  const nextList = [...existing];
  nextList[index] = updated;
  writeNotes(nextList);
  return updated;
}

export async function mockDeleteCalendarNote(id: number): Promise<void> {
  const existing = readNotes();
  const filtered = existing.filter((item) => item.id !== id);
  if (filtered.length === existing.length) {
    throw new ApiError({
      status: 404,
      error: "Not Found",
      message: "Calendar note not found",
      timestamp: new Date().toISOString(),
      fieldErrors: null,
    });
  }
  writeNotes(filtered);
}

export async function mockGetWeather(
  lat?: number,
  lon?: number,
): Promise<WeatherResponse> {
  const now = new Date();
  const addDays = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };

  return {
    locationName: lat !== undefined ? "Vị trí hiện tại (Mock)" : "Tokyo",
    isDefaultLocation: lat === undefined,
    latitude: lat ?? 35.68,
    longitude: lon ?? 139.77,
    currentTemp: 15.4,
    weatherCode: 2,
    todayMax: 18.2,
    todayMin: 9.8,
    dailyForecast: [
      { date: addDays(1), weatherCode: 1, tempMax: 19.0, tempMin: 10.2 },
      { date: addDays(2), weatherCode: 3, tempMax: 16.5, tempMin: 9.4 },
      { date: addDays(3), weatherCode: 61, tempMax: 14.0, tempMin: 8.1 },
    ],
    fetchedAt: now.toISOString(),
  };
}

const MOCK_TOPICS = [
  { key: "vn", label: "Tin Việt Nam" },
  { key: "finance", label: "Tài chính" },
  { key: "sports", label: "Thể thao" },
  { key: "ai", label: "AI" },
  { key: "security", label: "Hack & Bảo mật" },
  { key: "game", label: "Game" },
];

export async function mockGetNews(
  topic = "vn",
  limit = 10,
): Promise<NewsFeedResponse> {
  const matched =
    MOCK_TOPICS.find((item) => item.key === topic) ?? MOCK_TOPICS[0];
  const now = new Date().toISOString();

  return {
    topic: matched.key,
    topicLabel: matched.label,
    topics: MOCK_TOPICS,
    articles: Array.from({ length: Math.min(limit, 5) }, (_, idx) => ({
      title: `[Mock] Tin mẫu ${matched.label} #${idx + 1}`,
      link: "https://vnexpress.net",
      source: "Mock Feed",
      pubDate: now,
    })),
    fetchedAt: now,
  };
}
