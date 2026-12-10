"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getTokyoTransit, getTokyoTransitMetadata } from "@/lib/api/transit";
import { TransitLineStationsModal } from "@/features/hub/transit-line-stations-modal";
import { TransitRouteTab } from "@/features/hub/transit-route-tab";
import { TransitStationTab } from "@/features/hub/transit-station-tab";
import type {
  TransitLineStatus,
  TransitMetadataResponse,
  TransitOverviewResponse,
  TransitStatus,
} from "@/types";

type TransitSectionTab = "status" | "route" | "stations";
type TransitFilter = "all" | "pinned" | "Tokyo Metro" | "Toei";

const PINNED_STORAGE_PREFIX = "plh_pinned_transit_v1";
const PINNED_STATIONS_STORAGE_PREFIX = "plh_pinned_transit_stations_v1";

function readStringArray(storageKey: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function writeStringArray(storageKey: string, values: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(values));
  } catch {
    // Ignore storage quota errors
  }
}

function getStatusBadgeClass(status: TransitStatus): string {
  switch (status) {
    case "NORMAL":
      return "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300";
    case "DELAY":
      return "bg-amber-500/20 text-amber-800 dark:bg-amber-500/25 dark:text-amber-300";
    case "SUSPENDED":
      return "bg-red-500/20 text-red-700 dark:bg-red-500/25 dark:text-red-300";
    default:
      return "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400";
  }
}

export function TransitWidget() {
  const { user } = useAuth();
  const userKey = user?.sub ?? user?.email ?? "default";
  const storageKey = `${PINNED_STORAGE_PREFIX}:${userKey}`;
  const stationStorageKey = `${PINNED_STATIONS_STORAGE_PREFIX}:${userKey}`;

  const [activeTab, setActiveTab] = useState<TransitSectionTab>("status");

  const [data, setData] = useState<TransitOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [filter, setFilter] = useState<TransitFilter>("all");
  const [pinnedCodes, setPinnedCodes] = useState<string[]>(() =>
    readStringArray(storageKey),
  );

  const [metadata, setMetadata] = useState<TransitMetadataResponse | null>(null);
  const [metadataError, setMetadataError] = useState<string | null>(null);

  const [selectedLineForModal, setSelectedLineForModal] =
    useState<TransitLineStatus | null>(null);
  const [pinnedStationHubIds, setPinnedStationHubIds] = useState<string[]>(() =>
    readStringArray(stationStorageKey),
  );
  const [selectedStationHubId, setSelectedStationHubId] = useState<
    string | null
  >(null);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const res = await getTokyoTransit(false, controller.signal);
        if (!controller.signal.aborted) {
          setData(res);
          setErrorMessage(null);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Không thể tải trạng thái tàu điện Tokyo.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };
    void load();
    return () => controller.abort();
  }, []);

  const needsMetadata = activeTab !== "status" || selectedLineForModal !== null;
  const metadataLoading = needsMetadata && metadata === null && metadataError === null;

  // Lazy-load station/line metadata once needed (for route tab, stations tab, or line modal)
  useEffect(() => {
    if (!needsMetadata || metadata !== null || metadataError !== null) {
      return;
    }

    const controller = new AbortController();
    getTokyoTransitMetadata(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setMetadata(res);
          setMetadataError(null);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setMetadataError(
          err instanceof Error
            ? err.message
            : "Không thể tải dữ liệu ga và tuyến từ ODPT.",
        );
      });
    return () => controller.abort();
  }, [needsMetadata, metadata, metadataError]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const res = await getTokyoTransit(true);
      setData(res);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Không thể cập nhật trạng thái tàu điện.",
      );
    } finally {
      setRefreshing(false);
    }
  }

  function togglePin(code: string) {
    setPinnedCodes((prev) => {
      const next = prev.includes(code)
        ? prev.filter((item) => item !== code)
        : [...prev, code];
      writeStringArray(storageKey, next);
      return next;
    });
  }

  function togglePinStation(hubId: string) {
    setPinnedStationHubIds((prev) => {
      const next = prev.includes(hubId)
        ? prev.filter((item) => item !== hubId)
        : [...prev, hubId];
      writeStringArray(stationStorageKey, next);
      return next;
    });
  }

  const lines = useMemo(() => data?.lines ?? [], [data]);

  const issueCount = useMemo(
    () =>
      lines.filter(
        (line) => line.status === "DELAY" || line.status === "SUSPENDED",
      ).length,
    [lines],
  );

  const visibleLines = useMemo(() => {
    let filtered: TransitLineStatus[] = lines;
    if (filter === "pinned") {
      filtered = lines.filter((l) => pinnedCodes.includes(l.code));
    } else if (filter === "Tokyo Metro" || filter === "Toei") {
      filtered = lines.filter((l) => l.operator === filter);
    }

    return [...filtered].sort((a, b) => {
      const aPinned = pinnedCodes.includes(a.code) ? 0 : 1;
      const bPinned = pinnedCodes.includes(b.code) ? 0 : 1;
      return aPinned - bPinned;
    });
  }, [lines, filter, pinnedCodes]);

  const filterTabs: Array<{ id: TransitFilter; label: string }> = [
    { id: "all", label: `Tất cả (${lines.length || 13})` },
    { id: "pinned", label: `Đã ghim (${pinnedCodes.length})` },
    { id: "Tokyo Metro", label: "Tokyo Metro (9)" },
    { id: "Toei", label: "Toei (4)" },
  ];

  const topTabs: Array<{ id: TransitSectionTab; label: string }> = [
    { id: "status", label: "Trạng thái tuyến" },
    { id: "route", label: "Tra cứu lộ trình" },
    { id: "stations", label: "Ga & Giờ tàu" },
  ];

  const selectedLineDetail = useMemo(() => {
    if (!selectedLineForModal || !metadata) return null;
    return (
      metadata.lines.find((l) => l.code === selectedLineForModal.code) ?? null
    );
  }, [selectedLineForModal, metadata]);

  return (
    <section className="rounded-2xl border border-sky-200/80 bg-white/85 p-4 shadow-sm backdrop-blur sm:p-5 dark:border-slate-800 dark:bg-slate-900/75">
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-sky-500" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Tàu điện Tokyo (Metro &amp; Toei)
          </h2>
          {data && data.configured && (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                issueCount > 0
                  ? "bg-amber-500/20 text-amber-800 dark:bg-amber-500/25 dark:text-amber-300"
                  : "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
              }`}
            >
              {issueCount > 0
                ? `${issueCount} tuyến có sự cố`
                : `${lines.length}/${lines.length} Bình thường`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <a
            href="https://transit.yahoo.co.jp/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-white hover:text-blue-600 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-sky-300"
          >
            Yahoo!乗換 ↗
          </a>
          {activeTab === "status" && (
            <button
              type="button"
              disabled={refreshing || loading}
              onClick={() => void handleRefresh()}
              className="rounded-md border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-medium text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
            >
              {refreshing || loading ? "Đang tải..." : "↻ Cập nhật"}
            </button>
          )}
        </div>
      </div>

      {/* Top section tabs */}
      <div className="mb-4 flex flex-wrap gap-1.5 border-b border-slate-200/80 pb-3 dark:border-slate-800">
        {topTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-slate-900 text-white shadow-xs dark:bg-sky-500 dark:text-slate-950"
                  : "border border-slate-200 bg-slate-50/80 text-slate-600 hover:bg-white dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {data && !data.configured && (
        <div
          role="status"
          className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
        >
          Chưa cấu hình <code>ODPT_API_KEY</code> trên <code>lab-server</code>.
          Sau khi đăng ký key miễn phí tại{" "}
          <a
            href="https://developer.odpt.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline"
          >
            developer.odpt.org
          </a>{" "}
          và thêm vào biến môi trường server, dữ liệu thời gian thực sẽ tự động
          cập nhật.
        </div>
      )}

      {errorMessage && activeTab === "status" && (
        <div
          role="alert"
          className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {errorMessage}
        </div>
      )}

      {metadataError && activeTab !== "status" && (
        <div
          role="alert"
          className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {metadataError}
        </div>
      )}

      {activeTab === "status" && (
        <>
          {/* Filter bar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {filterTabs.map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-blue-600 text-white dark:bg-sky-500"
                        : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-white dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {data?.fetchedAt && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Cập nhật:{" "}
                {new Date(data.fetchedAt).toLocaleTimeString("vi-VN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            )}
          </div>

          {/* Lines grid */}
          {loading && lines.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Đang tải trạng thái các tuyến tàu...
            </div>
          ) : visibleLines.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              {filter === "pinned"
                ? "Bạn chưa ghim tuyến nào. Bấm biểu tượng ★ trên tuyến bạn hay đi để ghim lên đầu."
                : "Không có tuyến nào phù hợp bộ lọc."}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {visibleLines.map((line) => {
                const pinned = pinnedCodes.includes(line.code);
                const hasIssue =
                  line.status === "DELAY" || line.status === "SUSPENDED";

                return (
                  <div
                    key={line.code}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedLineForModal(line)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedLineForModal(line);
                      }
                    }}
                    className={`flex cursor-pointer flex-col justify-between gap-2 rounded-xl border p-3.5 text-left transition hover:border-blue-300 dark:hover:border-sky-700 ${
                      hasIssue
                        ? "border-amber-300/80 bg-amber-50/40 dark:border-amber-700/60 dark:bg-amber-950/20"
                        : "border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs"
                          style={{ backgroundColor: line.color }}
                        >
                          {line.code}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {line.name}
                            </p>
                            <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                              {line.nameJa}
                            </span>
                          </div>
                          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                            {line.operator} • Bấm để xem các ga
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(line.status)}`}
                        >
                          {line.statusLabel}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            togglePin(line.code);
                          }}
                          title={pinned ? "Bỏ ghim tuyến" : "Ghim tuyến hay đi"}
                          aria-label={
                            pinned ? `Bỏ ghim ${line.name}` : `Ghim ${line.name}`
                          }
                          className={`rounded-md p-1 text-sm leading-none transition ${
                            pinned
                              ? "text-amber-500 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/50"
                              : "text-slate-400 hover:bg-slate-100 hover:text-amber-500 dark:hover:bg-slate-800"
                          }`}
                        >
                          {pinned ? "★" : "☆"}
                        </button>
                      </div>
                    </div>

                    {(line.detailJa || line.detailEn) && (
                      <p className="border-t border-slate-200/70 pt-2 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800/80 dark:text-slate-300">
                        {line.detailJa ?? line.detailEn}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {activeTab === "route" && (
        <TransitRouteTab
          stations={metadata?.stations ?? []}
          metadataLoading={metadataLoading}
          configured={metadata?.configured ?? data?.configured ?? false}
        />
      )}

      {activeTab === "stations" && (
        <TransitStationTab
          stations={metadata?.stations ?? []}
          metadataLoading={metadataLoading}
          configured={metadata?.configured ?? data?.configured ?? false}
          pinnedHubIds={pinnedStationHubIds}
          onTogglePinStation={togglePinStation}
          selectedHubId={selectedStationHubId}
          onSelectHubId={setSelectedStationHubId}
        />
      )}

      {selectedLineForModal && (
        <TransitLineStationsModal
          lineStatus={selectedLineForModal}
          lineDetail={selectedLineDetail}
          loading={metadataLoading}
          onClose={() => setSelectedLineForModal(null)}
          onSelectStation={(hubId) => {
            setSelectedLineForModal(null);
            setSelectedStationHubId(hubId);
            setActiveTab("stations");
          }}
        />
      )}
    </section>
  );
}
