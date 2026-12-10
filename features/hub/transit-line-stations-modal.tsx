"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { TransitLineDetail, TransitLineStatus } from "@/types";

interface TransitLineStationsModalProps {
  lineStatus: TransitLineStatus;
  lineDetail: TransitLineDetail | null;
  loading: boolean;
  onClose: () => void;
  onSelectStation: (hubId: string) => void;
}

export function TransitLineStationsModal({
  lineStatus,
  lineDetail,
  loading,
  onClose,
  onSelectStation,
}: TransitLineStationsModalProps) {
  const stations = lineDetail?.stations ?? [];

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Danh sách ga tuyến ${lineStatus.name}`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: lineStatus.color }}
            >
              {lineStatus.code}
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {lineStatus.name}{" "}
                <span className="font-normal text-slate-500 dark:text-slate-400">
                  {lineStatus.nameJa}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {lineStatus.operator} • {stations.length} ga
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            Đóng ✕
          </button>
        </div>

        <div className="custom-scrollbar overflow-y-auto p-4">
          {loading && stations.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Đang tải danh sách các ga...
            </p>
          ) : stations.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Không có dữ liệu ga cho tuyến này.
            </p>
          ) : (
            <ol className="relative space-y-2 border-l-2 pl-4" style={{ borderColor: lineStatus.color }}>
              {stations.map((station) => (
                <li key={station.stationId} className="relative">
                  <span
                    className="absolute -left-5.25 top-2.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-slate-900"
                    style={{ backgroundColor: lineStatus.color }}
                  />
                  <button
                    type="button"
                    onClick={() => onSelectStation(station.hubId)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-left transition hover:border-blue-300 hover:bg-blue-50/50 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-sky-700 dark:hover:bg-slate-800/70"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {station.code && (
                          <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {station.code}
                          </span>
                        )}
                        <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {station.name}
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                          {station.nameJa}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {station.connectingLines.map((conn) => (
                        <span
                          key={conn.code}
                          title={`${conn.name} (${conn.nameJa})`}
                          className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                          style={{ backgroundColor: conn.color }}
                        >
                          {conn.code}
                        </span>
                      ))}
                    </div>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
