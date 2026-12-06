"use client";

import Link from "next/link";
import { CalendarWidget } from "@/features/hub/calendar-widget";
import { NewsWidget } from "@/features/hub/news-widget";
import { WeatherWidget } from "@/features/hub/weather-widget";
import { useAuth } from "@/hooks/use-auth";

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

  return (
    <div className="flex flex-1 flex-col gap-4">
      {authMode === "mock" && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs text-blue-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200">
          Đang chạy ở chế độ <strong>Mock Local</strong> — ghi chú lịch được lưu
          tạm trong <code>localStorage</code>, thời tiết và tin tức dùng dữ liệu
          mẫu.
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        {/* Cột trái (~67%): Bảng lịch cột mốc */}
        <CalendarWidget />

        {/* Cột phải (~33%): Thời tiết + Tin tức */}
        <div className="flex flex-col gap-5">
          <WeatherWidget />
          <NewsWidget />
        </div>
      </div>
    </div>
  );
}
