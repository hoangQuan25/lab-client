import { ApiError, type CalendarNote, type CreateCalendarNoteRequest, type CurrencyRateResponse, type NewsFeedResponse, type StationTimetableResponse, type TransitMetadataResponse, type TransitOverviewResponse, type TransitRouteResponse, type UpdateCalendarNoteRequest, type WeatherResponse } from "@/types";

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
        isCountdown: false,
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
        isCountdown: false,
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
    isCountdown: false,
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

function clearExpiredMockCountdowns(
  notes: CalendarNote[],
  todayIso: string,
): CalendarNote[] {
  let changed = false;
  const next = notes.map((note) => {
    if (note.isCountdown && note.startDate < todayIso) {
      changed = true;
      return { ...note, isCountdown: false };
    }
    return note;
  });
  if (changed) {
    writeNotes(next);
  }
  return next;
}

export async function mockListCountdowns(
  todayIso: string,
): Promise<CalendarNote[]> {
  const cleaned = clearExpiredMockCountdowns(readNotes(), todayIso);
  return cleaned
    .filter((note) => note.isCountdown)
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.id - b.id);
}

export async function mockAddCountdown(
  id: number,
  todayIso: string,
): Promise<CalendarNote> {
  const notes = clearExpiredMockCountdowns(readNotes(), todayIso);
  const index = notes.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new ApiError({
      status: 404,
      error: "Not Found",
      message: "Calendar note not found",
      timestamp: new Date().toISOString(),
      fieldErrors: null,
    });
  }
  const target = notes[index];
  if (target.startDate < todayIso) {
    throw new ApiError({
      status: 400,
      error: "Bad Request",
      message: "Sự kiện này đã qua, không thể thêm bộ đếm ngược.",
      timestamp: new Date().toISOString(),
      fieldErrors: null,
    });
  }
  if (target.isCountdown) {
    return target;
  }
  const activeCount = notes.filter(
    (item) => item.isCountdown && item.startDate >= todayIso,
  ).length;
  if (activeCount >= 3) {
    throw new ApiError({
      status: 400,
      error: "Bad Request",
      message:
        "Đã đạt tối đa 3 bộ đếm ngược. Hãy xóa bớt trước khi thêm mới.",
      timestamp: new Date().toISOString(),
      fieldErrors: null,
    });
  }
  const updated: CalendarNote = {
    ...target,
    isCountdown: true,
    updatedAt: new Date().toISOString(),
  };
  const next = [...notes];
  next[index] = updated;
  writeNotes(next);
  return updated;
}

export async function mockRemoveCountdown(id: number): Promise<void> {
  const notes = readNotes();
  const index = notes.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new ApiError({
      status: 404,
      error: "Not Found",
      message: "Calendar note not found",
      timestamp: new Date().toISOString(),
      fieldErrors: null,
    });
  }
  if (notes[index].isCountdown) {
    const next = [...notes];
    next[index] = {
      ...notes[index],
      isCountdown: false,
      updatedAt: new Date().toISOString(),
    };
    writeNotes(next);
  }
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

const MOCK_USD_RATES: Record<string, number> = {
  USD: 1,
  VND: 25400,
  JPY: 150.5,
  EUR: 0.92,
  GBP: 0.79,
  KRW: 1395,
  SGD: 1.34,
  AUD: 1.54,
  CNY: 7.25,
  THB: 34.4,
  TWD: 32.3,
  CAD: 1.4,
  CHF: 0.88,
  HKD: 7.78,
};

export async function mockGetCurrencyRate(
  from: string,
  to: string,
): Promise<CurrencyRateResponse> {
  const base = from.toUpperCase();
  const target = to.toUpperCase();
  const basePerUsd = MOCK_USD_RATES[base] ?? 1;
  const targetPerUsd = MOCK_USD_RATES[target] ?? 1;
  return {
    base,
    target,
    rate: Number((targetPerUsd / basePerUsd).toFixed(6)),
    fetchedAt: new Date().toISOString(),
    providerUpdatedAt: new Date().toUTCString(),
  };
}

export async function mockGetTokyoTransit(): Promise<TransitOverviewResponse> {
  const now = new Date().toISOString();
  const baseLines: Array<{
    code: string;
    name: string;
    nameJa: string;
    operator: string;
    color: string;
  }> = [
    { code: "G", name: "Ginza Line", nameJa: "銀座線", operator: "Tokyo Metro", color: "#FF9500" },
    { code: "M", name: "Marunouchi Line", nameJa: "丸ノ内線", operator: "Tokyo Metro", color: "#F62E36" },
    { code: "H", name: "Hibiya Line", nameJa: "日比谷線", operator: "Tokyo Metro", color: "#B5B5AC" },
    { code: "T", name: "Tozai Line", nameJa: "東西線", operator: "Tokyo Metro", color: "#009BBF" },
    { code: "C", name: "Chiyoda Line", nameJa: "千代田線", operator: "Tokyo Metro", color: "#00BB85" },
    { code: "Y", name: "Yurakucho Line", nameJa: "有楽町線", operator: "Tokyo Metro", color: "#C1A470" },
    { code: "Z", name: "Hanzomon Line", nameJa: "半蔵門線", operator: "Tokyo Metro", color: "#8F76D6" },
    { code: "N", name: "Namboku Line", nameJa: "南北線", operator: "Tokyo Metro", color: "#00AC9B" },
    { code: "F", name: "Fukutoshin Line", nameJa: "副都心線", operator: "Tokyo Metro", color: "#9C5E31" },
    { code: "A", name: "Asakusa Line", nameJa: "浅草線", operator: "Toei", color: "#EC6E65" },
    { code: "I", name: "Mita Line", nameJa: "三田線", operator: "Toei", color: "#0067B0" },
    { code: "S", name: "Shinjuku Line", nameJa: "新宿線", operator: "Toei", color: "#B0BF1E" },
    { code: "E", name: "Oedo Line", nameJa: "大江戸線", operator: "Toei", color: "#CE045B" },
  ];

  return {
    configured: true,
    fetchedAt: now,
    lines: baseLines.map((line) =>
      line.code === "T"
        ? {
            ...line,
            status: "DELAY",
            statusLabel: "Trễ chuyến",
            detailJa: "[Mock] 強風の影響で、一部列車に遅れが出ています。",
            detailEn: "[Mock] Some trains are delayed due to strong winds.",
            updatedAt: now,
          }
        : {
            ...line,
            status: "NORMAL",
            statusLabel: "Bình thường",
            detailJa: "現在、平常どおり運転しています。",
            detailEn: "Operating on schedule.",
            updatedAt: now,
          },
    ),
  };
}

export async function mockGetTokyoTransitMetadata(): Promise<TransitMetadataResponse> {
  return {
    configured: true,
    lines: [
      {
        code: "G",
        name: "Ginza Line",
        nameJa: "銀座線",
        operator: "Tokyo Metro",
        color: "#FF9500",
        stations: [
          {
            stationId: "odpt.Station:TokyoMetro.Ginza.Shibuya",
            hubId: "shibuya",
            code: "G01",
            name: "Shibuya",
            nameJa: "渋谷",
            connectingLines: [],
          },
          {
            stationId: "odpt.Station:TokyoMetro.Ginza.Shimbashi",
            hubId: "shimbashi",
            code: "G08",
            name: "Shimbashi",
            nameJa: "新橋",
            connectingLines: [
              { code: "A", name: "Asakusa Line", nameJa: "浅草線", operator: "Toei", color: "#EC6E65" },
            ],
          },
        ],
      },
      {
        code: "A",
        name: "Asakusa Line",
        nameJa: "浅草線",
        operator: "Toei",
        color: "#EC6E65",
        stations: [
          {
            stationId: "odpt.Station:Toei.Asakusa.Shimbashi",
            hubId: "shimbashi",
            code: "A10",
            name: "Shimbashi",
            nameJa: "新橋",
            connectingLines: [
              { code: "G", name: "Ginza Line", nameJa: "銀座線", operator: "Tokyo Metro", color: "#FF9500" },
            ],
          },
          {
            stationId: "odpt.Station:Toei.Asakusa.Asakusa",
            hubId: "asakusa",
            code: "A18",
            name: "Asakusa",
            nameJa: "浅草",
            connectingLines: [],
          },
        ],
      },
    ],
    stations: [
      {
        hubId: "asakusa",
        name: "Asakusa",
        nameJa: "浅草",
        codes: ["A18"],
        lines: [
          { code: "A", name: "Asakusa Line", nameJa: "浅草線", operator: "Toei", color: "#EC6E65", stationId: "odpt.Station:Toei.Asakusa.Asakusa", stationCode: "A18" },
        ],
      },
      {
        hubId: "shibuya",
        name: "Shibuya",
        nameJa: "渋谷",
        codes: ["G01"],
        lines: [
          { code: "G", name: "Ginza Line", nameJa: "銀座線", operator: "Tokyo Metro", color: "#FF9500", stationId: "odpt.Station:TokyoMetro.Ginza.Shibuya", stationCode: "G01" },
        ],
      },
      {
        hubId: "shimbashi",
        name: "Shimbashi",
        nameJa: "新橋",
        codes: ["G08", "A10"],
        lines: [
          { code: "G", name: "Ginza Line", nameJa: "銀座線", operator: "Tokyo Metro", color: "#FF9500", stationId: "odpt.Station:TokyoMetro.Ginza.Shimbashi", stationCode: "G08" },
          { code: "A", name: "Asakusa Line", nameJa: "浅草線", operator: "Toei", color: "#EC6E65", stationId: "odpt.Station:Toei.Asakusa.Shimbashi", stationCode: "A10" },
        ],
      },
    ],
  };
}

export async function mockFindTokyoTransitRoutes(
  fromHubId: string,
  toHubId: string,
): Promise<TransitRouteResponse> {
  return {
    configured: true,
    from: { hubId: fromHubId, name: "Shibuya", nameJa: "渋谷", code: "G01" },
    to: { hubId: toHubId, name: "Asakusa", nameJa: "浅草", code: "A18" },
    routes: [
      {
        label: "Nhanh nhất",
        totalMinutes: 25,
        transferCount: 1,
        fareIc: 328,
        fareTicket: 330,
        transferDiscountApplied: true,
        fareNote: "Đã áp dụng giảm giá nối tuyến Metro ↔ Toei ¥70 (thẻ IC / vé nối tuyến 連絡きっぷ).",
        hasDelayedLine: false,
        segments: [
          {
            lineCode: "G",
            lineName: "Ginza Line",
            lineNameJa: "銀座線",
            operator: "Tokyo Metro",
            color: "#FF9500",
            lineStatus: "NORMAL",
            lineStatusLabel: "Bình thường",
            directionLabel: "Hướng Asakusa (浅草)",
            fromStation: { hubId: "shibuya", name: "Shibuya", nameJa: "渋谷", code: "G01" },
            toStation: { hubId: "shimbashi", name: "Shimbashi", nameJa: "新橋", code: "G08" },
            stopCount: 7,
            durationMinutes: 14,
            intermediateStations: [],
          },
          {
            lineCode: "A",
            lineName: "Asakusa Line",
            lineNameJa: "浅草線",
            operator: "Toei",
            color: "#EC6E65",
            lineStatus: "NORMAL",
            lineStatusLabel: "Bình thường",
            directionLabel: "Hướng Oshiage (押上)",
            fromStation: { hubId: "shimbashi", name: "Shimbashi", nameJa: "新橋", code: "A10" },
            toStation: { hubId: "asakusa", name: "Asakusa", nameJa: "浅草", code: "A18" },
            stopCount: 8,
            durationMinutes: 16,
            intermediateStations: [],
          },
        ],
      },
    ],
  };
}

export async function mockGetStationTimetable(
  hubId: string,
): Promise<StationTimetableResponse> {
  return {
    configured: true,
    station: {
      hubId,
      name: "Shibuya",
      nameJa: "渋谷",
      codes: ["G01"],
      lines: [
        { code: "G", name: "Ginza Line", nameJa: "銀座線", operator: "Tokyo Metro", color: "#FF9500", stationId: "odpt.Station:TokyoMetro.Ginza.Shibuya", stationCode: "G01" },
      ],
    },
    calendarType: "Weekday",
    calendarLabel: "Ngày thường (Weekday)",
    tokyoTime: "13:10",
    groups: [
      {
        lineCode: "G",
        lineName: "Ginza Line",
        lineNameJa: "銀座線",
        operator: "Tokyo Metro",
        color: "#FF9500",
        directionLabel: "Hướng Asakusa",
        upcomingTrains: [
          {
            departureTime: "13:14",
            trainType: "Local",
            trainTypeJa: "各停",
            destination: "Asakusa",
            destinationJa: "浅草",
            platform: "1",
          },
        ],
      },
    ],
  };
}
