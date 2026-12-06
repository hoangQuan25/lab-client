"use client";

import { useEffect, useState } from "react";
import { getWeather } from "@/lib/api/weather";
import type { WeatherResponse } from "@/types";

interface WeatherVisual {
  icon: string;
  label: string;
}

function describeWmoCode(code: number): WeatherVisual {
  if (code === 0) return { icon: "☀️", label: "Trời quang" };
  if (code === 1 || code === 2) return { icon: "🌤️", label: "Ít mây" };
  if (code === 3) return { icon: "☁️", label: "Nhiều mây" };
  if (code === 45 || code === 48) return { icon: "🌫️", label: "Sương mù" };
  if (code >= 51 && code <= 57) return { icon: "🌦️", label: "Mưa phùn" };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82))
    return { icon: "🌧️", label: "Mưa" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return { icon: "❄️", label: "Tuyết rơi" };
  if (code >= 95) return { icon: "⛈️", label: "Giông bão" };
  return { icon: "⛅", label: "Có mây" };
}

function formatDayShort(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  const days = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  const dayLabel = days[date.getDay()] ?? "";
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  return `${dayLabel} ${dd}/${mm}`;
}

function getTemperatureColorClass(temp: number): string {
  const rounded = Math.round(temp);
  if (rounded >= 30) {
    return "text-orange-600 dark:text-orange-400";
  }
  if (rounded >= 20) {
    return "text-amber-500 dark:text-yellow-400";
  }
  if (rounded >= 10) {
    return "text-emerald-600 dark:text-emerald-400";
  }
  return "text-blue-600 dark:text-sky-400";
}

export function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [coords, setCoords] = useState<
    { lat: number; lon: number } | undefined
  >(undefined);

  async function fetchWeatherData(
    targetCoords?: { lat: number; lon: number },
    signal?: AbortSignal,
  ) {
    try {
      const data = await getWeather(targetCoords, signal);
      if (!signal?.aborted) {
        setWeather(data);
        setErrorMessage(null);
      }
    } catch (err) {
      if (signal?.aborted) return;
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Không thể tải thông tin thời tiết.",
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    const run = async (targetCoords?: { lat: number; lon: number }) => {
      try {
        const data = await getWeather(targetCoords, controller.signal);
        if (!controller.signal.aborted) {
          setWeather(data);
          setErrorMessage(null);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Không thể tải thông tin thời tiết.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      void run(undefined);
      return () => controller.abort();
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (controller.signal.aborted) return;
        const nextCoords = {
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        };
        setCoords(nextCoords);
        void run(nextCoords);
      },
      () => {
        if (controller.signal.aborted) return;
        setCoords(undefined);
        void run(undefined);
      },
      { timeout: 5000, maximumAge: 600000 },
    );

    return () => controller.abort();
  }, []);

  function handleRefresh() {
    setLoading(true);
    setErrorMessage(null);
    void fetchWeatherData(coords);
  }

  const visual = weather ? describeWmoCode(weather.weatherCode) : null;

  return (
    <section className="rounded-2xl border border-sky-200/80 bg-white/85 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/75">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-sky-500" />
          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Thời tiết
          </h2>
          {weather && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
              {weather.locationName}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleRefresh}
          className="rounded-md border border-slate-200 bg-white/80 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-blue-300 hover:text-blue-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-sky-700 dark:hover:text-sky-300"
        >
          {loading ? "Đang tải..." : "Cập nhật"}
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
        >
          {errorMessage}
        </div>
      )}

      {!weather && loading && !errorMessage && (
        <div className="space-y-2 py-3 text-xs text-slate-500 dark:text-slate-400">
          Đang lấy dự báo thời tiết...
        </div>
      )}

      {weather && visual && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-4xl leading-none" aria-hidden="true">
                {visual.icon}
              </span>
              <div>
                <div className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                  {Math.round(weather.currentTemp)}°C
                </div>
                <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {visual.label}
                </div>
              </div>
            </div>

            <div className="text-right text-xs text-slate-600 dark:text-slate-400">
              <div>
                Cao:{" "}
                <span
                  className={`font-semibold ${getTemperatureColorClass(weather.todayMax)}`}
                >
                  {Math.round(weather.todayMax)}°
                </span>
              </div>
              <div>
                Thấp:{" "}
                <span
                  className={`font-semibold ${getTemperatureColorClass(weather.todayMin)}`}
                >
                  {Math.round(weather.todayMin)}°
                </span>
              </div>
              {weather.isDefaultLocation && (
                <div className="mt-0.5 text-[10px] text-slate-400">
                  Vị trí mặc định
                </div>
              )}
            </div>
          </div>

          {weather.dailyForecast.length > 0 && (
            <div className="grid grid-cols-3 gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
              {weather.dailyForecast.map((day) => {
                const dayVisual = describeWmoCode(day.weatherCode);
                return (
                  <div
                    key={day.date}
                    className="flex flex-col items-center rounded-xl border border-slate-200/70 bg-white/70 px-2 py-2 text-center dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      {formatDayShort(day.date)}
                    </span>
                    <span className="my-1 text-lg" aria-hidden="true">
                      {dayVisual.icon}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                      {Math.round(day.tempMax)}°{" "}
                      <span className="font-normal text-slate-400">
                        / {Math.round(day.tempMin)}°
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
