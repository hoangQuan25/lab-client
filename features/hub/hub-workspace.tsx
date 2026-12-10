"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarWidget } from "@/features/hub/calendar-widget";
import { useCountdowns } from "@/features/hub/countdown-utils";
import { CountdownWidget } from "@/features/hub/countdown-widget";
import { CurrencyWidget } from "@/features/hub/currency-widget";
import { NewsWidget } from "@/features/hub/news-widget";
import { TransitWidget } from "@/features/hub/transit-widget";
import { WeatherWidget } from "@/features/hub/weather-widget";
import { useAuth } from "@/hooks/use-auth";

type HubTab = "calendar" | "news" | "transit";

function AuthenticatedHub({ authMode }: { authMode: "cognito" | "mock" }) {
  const [activeTab, setActiveTab] = useState<HubTab>("calendar");
  const {
    countdowns,
    loading: countdownsLoading,
    addCountdown,
    removeCountdown,
    reloadCountdowns,
  } = useCountdowns();

  const tabs: Array<{ id: HubTab; label: string; description: string }> = [
    {
      id: "calendar",
      label: "Lịch",
      description: "Cột mốc & Đếm ngược",
    },
    {
      id: "news",
      label: "Tin tức",
      description: "Thời tiết, Tỷ giá & RSS",
    },
    {
      id: "transit",
      label: "Tàu điện",
      description: "Tokyo Metro & Toei",
    },
  ];

  return (
    <div className="flex flex-1 flex-col gap-4">
      {authMode === "mock" && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs text-blue-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200">
          Đang chạy ở chế độ <strong>Mock Local</strong> — ghi chú lịch được lưu
          tạm trong <code>localStorage</code>, thời tiết, tỷ giá và tin tức dùng
          dữ liệu mẫu.
        </div>
      )}

      <div className="flex flex-col gap-5 pb-24 lg:flex-row lg:items-start lg:pb-0">
        {/* Sidebar (desktop) / Floating bottom dock (mobile) */}
        <aside className="fixed inset-x-3 bottom-3 z-30 shrink-0 rounded-2xl border border-sky-300/90 bg-white/95 p-1.5 shadow-[0_8px_30px_rgba(15,23,42,0.18)] ring-1 ring-sky-500/15 backdrop-blur-md lg:sticky lg:inset-x-auto lg:bottom-auto lg:top-20 lg:z-auto lg:w-52 lg:border-sky-200/80 lg:bg-white/85 lg:p-3 lg:shadow-sm lg:ring-0 dark:border-sky-500/40 dark:bg-slate-800/95 dark:shadow-[0_12px_32px_rgba(0,0,0,0.65)] dark:ring-sky-400/20 dark:lg:border-slate-800 dark:lg:bg-slate-900/75 dark:lg:shadow-sm dark:lg:ring-0">
          <nav
            aria-label="Điều hướng chính"
            className="grid grid-cols-3 gap-1.5 lg:grid-cols-1"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition ${
                    active
                      ? "bg-blue-600 text-white shadow-sm dark:bg-sky-500/20 dark:text-sky-200 dark:ring-1 dark:ring-sky-400/50"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs ${
                      active
                        ? "bg-white/20 text-white dark:bg-sky-400/20 dark:text-sky-300"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {tab.id === "calendar" ? (
                      <svg
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="h-4 w-4"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z"
                          clipRule="evenodd"
                        />
                      </svg>
                    ) : tab.id === "news" ? (
                      <svg
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="h-4 w-4"
                      >
                        <path
                          fillRule="evenodd"
                          d="M2 4.75A2.75 2.75 0 0 1 4.75 2h7.5A2.75 2.75 0 0 1 15 4.75v10.5a1.25 1.25 0 0 0 2.5 0V6.5a.75.75 0 0 1 1.5 0v8.75A2.75 2.75 0 0 1 16.25 18H4.75A2.75 2.75 0 0 1 2 15.25V4.75ZM5.5 6a.75.75 0 0 0 0 1.5h6a.75.75 0 0 0 0-1.5h-6ZM5.5 9.5a.75.75 0 0 0 0 1.5h6a.75.75 0 0 0 0-1.5h-6ZM5.5 13a.75.75 0 0 0 0 1.5h3.5a.75.75 0 0 0 0-1.5H5.5Z"
                          clipRule="evenodd"
                        />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="h-4 w-4"
                      >
                        <path d="M5 3.75A2.75 2.75 0 0 1 7.75 1h4.5A2.75 2.75 0 0 1 15 3.75v9.5A2.75 2.75 0 0 1 12.25 16h-.44l1.47 1.72a.75.75 0 1 1-1.14.98L10.25 16.5h-.5L7.86 18.7a.75.75 0 1 1-1.14-.98L8.19 16h-.44A2.75 2.75 0 0 1 5 13.25v-9.5Zm2.75-1.25c-.69 0-1.25.56-1.25 1.25V9h7V3.75c0-.69-.56-1.25-1.25-1.25h-4.5ZM7.5 12.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm5 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
                      </svg>
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold sm:text-sm">
                      {tab.label}
                    </p>
                    <p
                      className={`hidden truncate text-[11px] lg:block ${
                        active
                          ? "text-blue-100 dark:text-sky-300/80"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {tab.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main tab content */}
        <div className="min-w-0 flex-1">
          {activeTab === "calendar" ? (
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,2.2fr)_minmax(270px,1fr)]">
              <CalendarWidget
                countdownNoteIds={countdowns.map((c) => c.id)}
                onAddCountdown={addCountdown}
                onNotesMutated={reloadCountdowns}
              />
              <CountdownWidget
                countdowns={countdowns}
                loading={countdownsLoading}
                onAddCountdown={addCountdown}
                onRemoveCountdown={removeCountdown}
              />
            </div>
          ) : activeTab === "news" ? (
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(300px,1fr)_minmax(0,2fr)]">
              <div className="flex flex-col gap-5">
                <WeatherWidget />
                <CurrencyWidget />
              </div>
              <NewsWidget />
            </div>
          ) : (
            <TransitWidget />
          )}
        </div>
      </div>
    </div>
  );
}

export function HubWorkspace() {
  const { status, user, authMode, isConfigured } = useAuth();

  if (status === "loading") {
    return (
      <section className="flex flex-1 items-center justify-center py-12">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Đang kiểm tra trạng thái đăng nhập...
        </p>
      </section>
    );
  }

  if (status !== "authenticated" || !user) {
    return (
      <section className="flex flex-1 flex-col items-start justify-center gap-6 py-12">
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300">
          Personal Life Hub · Lịch cột mốc · Thời tiết · Tin tức RSS
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
          Bảng điều khiển cá nhân{" "}
          <span className="text-blue-600 dark:text-sky-400">
            Personal Life Hub
          </span>
        </h1>
        <p className="max-w-xl text-base leading-7 text-slate-600 dark:text-slate-400">
          Mở một màn hình duy nhất mỗi ngày để theo dõi các cột mốc, ngày nghỉ
          trong tháng/năm, dự báo thời tiết tại vị trí hiện tại và 10 tin tức
          mới nhất theo chủ đề yêu thích.
        </p>

        {!isConfigured && (
          <div className="max-w-xl rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            Chưa cấu hình Amazon Cognito trong biến môi trường. Khi chạy local
            chưa có AWS Cognito, bạn có thể tạo <code>.env.local</code> với{" "}
            <code>NEXT_PUBLIC_AUTH_MODE=mock</code> để test giao diện và lịch cá
            nhân.
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400"
          >
            Đăng nhập
          </Link>
          <Link
            href="/register"
            className="rounded-md border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
          >
            Tạo tài khoản
          </Link>
        </div>
      </section>
    );
  }

  return <AuthenticatedHub authMode={authMode} />;
}
