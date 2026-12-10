"use client";

import { useMemo, useState } from "react";
import { findTokyoTransitRoutes } from "@/lib/api/transit";
import type {
  RouteOption,
  StationHub,
  TransitRouteResponse,
} from "@/types";

interface TransitRouteTabProps {
  stations: StationHub[];
  metadataLoading: boolean;
  configured: boolean;
}

function StationSearchSelect({
  id,
  label,
  stations,
  selectedHubId,
  onSelect,
}: {
  id: string;
  label: string;
  stations: StationHub[];
  selectedHubId: string;
  onSelect: (hubId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const selectedStation = useMemo(
    () => stations.find((s) => s.hubId === selectedHubId) ?? null,
    [stations, selectedHubId],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stations.slice(0, 12);
    return stations
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.nameJa.toLowerCase().includes(q) ||
          s.codes.some((c) => c.toLowerCase().includes(q)),
      )
      .slice(0, 15);
  }, [stations, query]);

  const displayValue = open
    ? query
    : selectedStation
      ? `${selectedStation.name} (${selectedStation.nameJa})${selectedStation.codes.length ? ` • ${selectedStation.codes.join("/")}` : ""}`
      : "";

  return (
    <div className="relative flex-1">
      <label
        htmlFor={id}
        className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400"
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={displayValue}
        placeholder="Nhập tên ga (Anh/Nhật) hoặc mã ga (vd: G01)..."
        onFocus={() => {
          setQuery("");
          setOpen(true);
        }}
        onBlur={() => {
          setTimeout(() => setOpen(false), 160);
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
      />

      {open && (
        <ul className="custom-scrollbar absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
              Không tìm thấy ga phù hợp.
            </li>
          ) : (
            filtered.map((station) => (
              <li key={station.hubId}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onSelect(station.hubId);
                    setQuery("");
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition hover:bg-blue-50 dark:hover:bg-slate-800 ${
                    station.hubId === selectedHubId
                      ? "bg-blue-50/80 font-semibold text-blue-700 dark:bg-sky-950/50 dark:text-sky-300"
                      : "text-slate-800 dark:text-slate-200"
                  }`}
                >
                  <span className="truncate">
                    {station.name}{" "}
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {station.nameJa}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    {station.lines.slice(0, 4).map((l) => (
                      <span
                        key={l.stationId}
                        className="flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
                        style={{ backgroundColor: l.color }}
                      >
                        {l.code}
                      </span>
                    ))}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

export function TransitRouteTab({
  stations,
  metadataLoading,
  configured,
}: TransitRouteTabProps) {
  const [fromHubId, setFromHubId] = useState("");
  const [toHubId, setToHubId] = useState("");
  const [searching, setSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<TransitRouteResponse | null>(null);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const [expandedStops, setExpandedStops] = useState<Record<string, boolean>>({});

  async function handleSearch() {
    if (!fromHubId || !toHubId) {
      setErrorMessage("Vui lòng chọn cả ga đi và ga đến.");
      return;
    }
    if (fromHubId === toHubId) {
      setErrorMessage("Ga đi và ga đến không được trùng nhau.");
      return;
    }

    setSearching(true);
    setErrorMessage(null);
    try {
      const res = await findTokyoTransitRoutes(fromHubId, toHubId);
      setResult(res);
      setExpandedIndex(0);
      setExpandedStops({});
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Không thể tra cứu lộ trình.",
      );
    } finally {
      setSearching(false);
    }
  }

  function handleSwap() {
    setFromHubId(toHubId);
    setToHubId(fromHubId);
  }

  if (!configured && !metadataLoading) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        Chưa cấu hình <code>ODPT_API_KEY</code> trên server để tra cứu lộ trình.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
          <StationSearchSelect
            id="transit-from-station"
            label="Ga đi"
            stations={stations}
            selectedHubId={fromHubId}
            onSelect={setFromHubId}
          />

          <button
            type="button"
            onClick={handleSwap}
            title="Đảo chiều ga đi / ga đến"
            className="self-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 sm:self-auto dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            ⇅
          </button>

          <StationSearchSelect
            id="transit-to-station"
            label="Ga đến"
            stations={stations}
            selectedHubId={toHubId}
            onSelect={setToHubId}
          />

          <button
            type="button"
            disabled={searching || metadataLoading}
            onClick={() => void handleSearch()}
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50 dark:bg-sky-500 dark:hover:bg-sky-600"
          >
            {searching ? "Đang tìm..." : "Tìm lộ trình"}
          </button>
        </div>

        {metadataLoading && (
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            Đang tải danh sách nhà ga Tokyo Metro &amp; Toei...
          </p>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {errorMessage}
        </div>
      )}

      {result && result.routes.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Không tìm thấy lộ trình phù hợp trong phạm vi 13 tuyến Tokyo Metro &amp; Toei.
        </div>
      )}

      {result && result.routes.length > 0 && (
        <div className="space-y-3">
          {result.routes.map((route: RouteOption, index: number) => {
            const isExpanded = expandedIndex === index;
            return (
              <div
                key={`${route.label}-${index}`}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white/90 transition dark:border-slate-800 dark:bg-slate-950/70"
              >
                <button
                  type="button"
                  onClick={() => setExpandedIndex(isExpanded ? null : index)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 p-3.5 text-left transition hover:bg-slate-50/80 dark:hover:bg-slate-900/60"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-600/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-sky-500/20 dark:text-sky-300">
                        {route.label}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        ~{route.totalMinutes} phút
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        •{" "}
                        {route.transferCount === 0
                          ? "Đi thẳng (0 lần chuyển)"
                          : `${route.transferCount} lần chuyển tuyến`}
                      </span>
                      {route.hasDelayedLine && (
                        <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                          Có tuyến đang trễ
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {route.segments.map((seg, segIdx) => (
                        <span key={`${seg.lineCode}-${segIdx}`} className="flex items-center gap-1">
                          {segIdx > 0 && (
                            <span className="text-[11px] text-slate-400">→</span>
                          )}
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-white"
                            style={{ backgroundColor: seg.color }}
                          >
                            {seg.lineCode}
                          </span>
                          <span className="text-[11px] text-slate-600 dark:text-slate-300">
                            {seg.lineName}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {route.fareIc !== null && (
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          ¥{route.fareIc}{" "}
                          <span className="text-[10px] font-normal text-slate-500">
                            (IC)
                          </span>
                        </p>
                        {route.fareTicket !== null && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            Vé giấy: ¥{route.fareTicket}
                          </p>
                        )}
                      </div>
                    )}
                    <span className="text-xs text-slate-400">
                      {isExpanded ? "▲" : "▼"}
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
                    {route.fareNote && (
                      <div
                        className={`mb-3 rounded-lg px-3 py-2 text-[11px] ${
                          route.transferDiscountApplied
                            ? "border border-emerald-200 bg-emerald-50/80 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400"
                        }`}
                      >
                        {route.fareNote}
                      </div>
                    )}

                    <div className="space-y-3">
                      {route.segments.map((seg, segIdx) => {
                        const stopKey = `${index}-${segIdx}`;
                        const showStops = Boolean(expandedStops[stopKey]);
                        return (
                          <div key={stopKey} className="space-y-2">
                            {segIdx > 0 && (
                              <div className="flex items-center gap-2 pl-2 text-[11px] font-medium text-blue-700 dark:text-sky-300">
                                <span>🔄 Chuyển tuyến tại</span>
                                <span className="font-bold">
                                  {seg.fromStation.name} ({seg.fromStation.nameJa})
                                </span>
                                <span>sang {seg.lineName}</span>
                              </div>
                            )}

                            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950/80">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white"
                                    style={{ backgroundColor: seg.color }}
                                  >
                                    {seg.lineCode}
                                  </span>
                                  <div>
                                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                      {seg.lineName}{" "}
                                      <span className="font-normal text-slate-500">
                                        • {seg.directionLabel}
                                      </span>
                                    </p>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                      {seg.fromStation.name} ({seg.fromStation.code || seg.fromStation.nameJa}) →{" "}
                                      {seg.toStation.name} ({seg.toStation.code || seg.toStation.nameJa}) •{" "}
                                      {seg.stopCount} ga (~{seg.durationMinutes} phút)
                                    </p>
                                  </div>
                                </div>

                                {seg.lineStatus !== "NORMAL" && (
                                  <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                                    {seg.lineStatusLabel}
                                  </span>
                                )}
                              </div>

                              {seg.intermediateStations.length > 0 && (
                                <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800/80">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedStops((prev) => ({
                                        ...prev,
                                        [stopKey]: !prev[stopKey],
                                      }))
                                    }
                                    className="text-[11px] font-medium text-blue-600 hover:underline dark:text-sky-400"
                                  >
                                    {showStops
                                      ? `Ẩn ${seg.intermediateStations.length} ga đi qua ▲`
                                      : `Xem ${seg.intermediateStations.length} ga đi qua ▼`}
                                  </button>

                                  {showStops && (
                                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                                      {seg.intermediateStations.map((st) => (
                                        <span
                                          key={`${stopKey}-${st.hubId}-${st.code}`}
                                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                        >
                                          {st.code ? `${st.code} ` : ""}
                                          {st.name} ({st.nameJa})
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
