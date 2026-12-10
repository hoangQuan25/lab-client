"use client";

import { useEffect, useMemo, useState } from "react";
import { getStationTimetable } from "@/lib/api/transit";
import type { StationHub, StationTimetableResponse } from "@/types";

interface TransitStationTabProps {
  stations: StationHub[];
  metadataLoading: boolean;
  configured: boolean;
  pinnedHubIds: string[];
  onTogglePinStation: (hubId: string) => void;
  selectedHubId: string | null;
  onSelectHubId: (hubId: string | null) => void;
}

function getTrainTypeBadgeClass(trainType: string): string {
  const lower = trainType.toLowerCase();
  if (lower.includes("limited") || lower.includes("airport")) {
    return "bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300";
  }
  if (lower.includes("express") || lower.includes("rapid") || lower.includes("liner")) {
    return "bg-amber-500/20 text-amber-800 dark:bg-amber-500/25 dark:text-amber-300";
  }
  return "bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
}

export function TransitStationTab({
  stations,
  metadataLoading,
  configured,
  pinnedHubIds,
  onTogglePinStation,
  selectedHubId,
  onSelectHubId,
}: TransitStationTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [timetable, setTimetable] = useState<StationTimetableResponse | null>(null);
  const [loadedHubId, setLoadedHubId] = useState<string | null>(null);
  const [timetableError, setTimetableError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedHubId) {
      return;
    }

    const controller = new AbortController();
    getStationTimetable(selectedHubId, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setTimetable(res);
          setTimetableError(null);
          setLoadedHubId(selectedHubId);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setTimetableError(
          err instanceof Error
            ? err.message
            : "Không thể tải giờ tàu sắp tới của ga này.",
        );
        setLoadedHubId(selectedHubId);
      });
    return () => controller.abort();
  }, [selectedHubId]);

  const loadingTimetable = Boolean(selectedHubId && loadedHubId !== selectedHubId);
  const activeTimetable =
    selectedHubId && timetable?.station?.hubId === selectedHubId ? timetable : null;
  const activeError =
    selectedHubId && loadedHubId === selectedHubId ? timetableError : null;

  const filteredStations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = onlyPinned
      ? stations.filter((s) => pinnedHubIds.includes(s.hubId))
      : stations;

    const searched = q
      ? base.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.nameJa.toLowerCase().includes(q) ||
            s.codes.some((c) => c.toLowerCase().includes(q)),
        )
      : base;

    return [...searched]
      .sort((a, b) => {
        const aPin = pinnedHubIds.includes(a.hubId) ? 0 : 1;
        const bPin = pinnedHubIds.includes(b.hubId) ? 0 : 1;
        if (aPin !== bPin) return aPin - bPin;
        return a.name.localeCompare(b.name);
      })
      .slice(0, 60);
  }, [stations, searchQuery, onlyPinned, pinnedHubIds]);

  if (!configured && !metadataLoading) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        Chưa cấu hình <code>ODPT_API_KEY</code> trên server để tra cứu nhà ga và giờ tàu.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: station search & list */}
      <div className={`space-y-3 lg:col-span-5 ${selectedHubId ? "hidden lg:block" : "block"}`}>
        <div className="flex flex-col gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm ga (vd: Shinjuku, 渋谷, G09)..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
          />

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setOnlyPinned(false)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                !onlyPinned
                  ? "bg-blue-600 text-white dark:bg-sky-500"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-white dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300"
              }`}
            >
              Tất cả ({stations.length})
            </button>
            <button
              type="button"
              onClick={() => setOnlyPinned(true)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                onlyPinned
                  ? "bg-blue-600 text-white dark:bg-sky-500"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-white dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300"
              }`}
            >
              Đã ghim ({pinnedHubIds.length})
            </button>
          </div>
        </div>

        <div className="custom-scrollbar max-h-115 space-y-2 overflow-y-auto pr-1">
          {metadataLoading && stations.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Đang tải danh sách nhà ga...
            </p>
          ) : filteredStations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              {onlyPinned
                ? "Bạn chưa ghim ga nào. Bấm ★ để ghim ga hay đi."
                : "Không tìm thấy ga phù hợp."}
            </div>
          ) : (
            filteredStations.map((station) => {
              const pinned = pinnedHubIds.includes(station.hubId);
              const selected = selectedHubId === station.hubId;
              return (
                <div
                  key={station.hubId}
                  onClick={() => onSelectHubId(station.hubId)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
                    selected
                      ? "border-blue-400 bg-blue-50/70 dark:border-sky-500 dark:bg-sky-950/30"
                      : "border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {station.name}
                      </p>
                      <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                        {station.nameJa}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      {station.lines.map((line) => (
                        <span
                          key={line.stationId}
                          title={`${line.name} (${line.stationCode})`}
                          className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: line.color }}
                        >
                          {line.stationCode || line.code}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePinStation(station.hubId);
                    }}
                    title={pinned ? "Bỏ ghim ga" : "Ghim ga yêu thích"}
                    className={`shrink-0 rounded-md p-1 text-sm leading-none transition ${
                      pinned
                        ? "text-amber-500 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/50"
                        : "text-slate-400 hover:bg-slate-100 hover:text-amber-500 dark:hover:bg-slate-800"
                    }`}
                  >
                    {pinned ? "★" : "☆"}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right: selected station details + upcoming trains */}
      <div className={`lg:col-span-7 ${selectedHubId ? "block" : "hidden lg:block"}`}>
        {selectedHubId && (
          <button
            type="button"
            onClick={() => onSelectHubId(null)}
            className="mb-2.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-white lg:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            ← Danh sách ga
          </button>
        )}
        {!selectedHubId ? (
          <div className="flex h-full min-h-60 items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Chọn một nhà ga ở danh sách bên trái để xem các tuyến đi qua và giờ tàu sắp tới.
          </div>
        ) : loadingTimetable ? (
          <div className="flex h-full min-h-60 items-center justify-center rounded-xl border border-slate-200 p-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Đang tải giờ tàu sắp tới...
          </div>
        ) : activeError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {activeError}
          </div>
        ) : activeTimetable && activeTimetable.station ? (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {activeTimetable.station.name}{" "}
                  <span className="font-normal text-slate-500 dark:text-slate-400">
                    {activeTimetable.station.nameJa}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Giờ Tokyo: <strong>{activeTimetable.tokyoTime}</strong> • {activeTimetable.calendarLabel}
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {activeTimetable.station.lines.map((line) => (
                  <span
                    key={line.stationId}
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                    style={{ backgroundColor: line.color }}
                  >
                    {line.stationCode || line.code} • {line.name}
                  </span>
                ))}
              </div>
            </div>

            {activeTimetable.groups.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                ODPT chưa có dữ liệu giờ tàu cho ga này.
              </p>
            ) : (
              <div className="space-y-3">
                {activeTimetable.groups.map((group, idx) => (
                  <div
                    key={`${group.lineCode}-${group.directionLabel}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/70"
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white"
                        style={{ backgroundColor: group.color }}
                      >
                        {group.lineCode}
                      </span>
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {group.lineName}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        • {group.directionLabel}
                      </span>
                    </div>

                    {group.upcomingTrains.length === 0 ? (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Không còn chuyến tàu nào trong ngày.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {group.upcomingTrains.map((train, tIdx) => (
                          <div
                            key={`${train.departureTime}-${tIdx}`}
                            className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                                {train.departureTime}
                              </span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${getTrainTypeBadgeClass(train.trainType)}`}
                              >
                                {train.trainType}
                                {train.trainTypeJa ? ` (${train.trainTypeJa})` : ""}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                              {train.destination && (
                                <span>
                                  → {train.destination}
                                  {train.destinationJa &&
                                  train.destinationJa !== train.destination
                                    ? ` (${train.destinationJa})`
                                    : ""}
                                </span>
                              )}
                              {train.platform && (
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  Sân ga {train.platform}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
