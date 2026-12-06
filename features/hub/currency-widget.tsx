"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CURRENCY_OPTIONS,
  CurrencyFlag,
} from "@/features/hub/currency-flag";
import { getCurrencyRate } from "@/lib/api/currency";
import type { CurrencyRateResponse } from "@/types";

function formatCurrencyValue(value: number, code: string): string {
  if (!Number.isFinite(value)) return "0";
  const maxFractionDigits =
    code === "VND" || code === "JPY" || code === "KRW" ? 2 : 4;
  return new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

function formatRateValue(rate: number): string {
  if (!Number.isFinite(rate)) return "0";
  const maxFractionDigits = rate >= 100 ? 2 : rate >= 1 ? 4 : 6;
  return new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(rate);
}

export function CurrencyWidget() {
  const [fromCurrency, setFromCurrency] = useState("JPY");
  const [toCurrency, setToCurrency] = useState("VND");
  const [amountInput, setAmountInput] = useState("1000");
  const [rateData, setRateData] = useState<CurrencyRateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refreshRate(
    from: string,
    to: string,
    signal?: AbortSignal,
  ) {
    try {
      const data = await getCurrencyRate(from, to, true, signal);
      if (!signal?.aborted) {
        setRateData(data);
        setErrorMessage(null);
      }
    } catch (err) {
      if (signal?.aborted) return;
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Không thể tải tỷ giá tiền tệ.",
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const data = await getCurrencyRate(
          fromCurrency,
          toCurrency,
          false,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setRateData(data);
          setErrorMessage(null);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Không thể tải tỷ giá tiền tệ.",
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
  }, [fromCurrency, toCurrency]);

  function handleRefresh() {
    setRefreshing(true);
    void refreshRate(fromCurrency, toCurrency);
  }

  function handleSwap() {
    setLoading(true);
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  }

  const parsedAmount = useMemo(() => {
    const cleaned = amountInput.replaceAll(",", "").trim();
    if (!cleaned) return 0;
    const num = Number(cleaned);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  }, [amountInput]);

  const convertedAmount = useMemo(() => {
    if (!rateData) return null;
    return parsedAmount * rateData.rate;
  }, [parsedAmount, rateData]);

  return (
    <section className="rounded-2xl border border-sky-200/80 bg-white/85 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/75">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Tỷ giá tiền tệ
          </h2>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing || loading}
          className="rounded-md border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-medium text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
        >
          {refreshing ? "Đang tải..." : "↻ Cập nhật"}
        </button>
      </div>

      {errorMessage && (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {errorMessage}
        </div>
      )}

      {/* From - Swap - To selectors */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
        <div>
          <label
            htmlFor="currency-from"
            className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400"
          >
            Từ
          </label>
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950/70">
            <CurrencyFlag code={fromCurrency} />
            <select
              id="currency-from"
              value={fromCurrency}
              onChange={(e) => {
                setLoading(true);
                setFromCurrency(e.target.value);
              }}
              className="w-full bg-transparent text-xs font-semibold text-slate-900 outline-none dark:text-slate-100"
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option
                  key={opt.code}
                  value={opt.code}
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  {opt.code} · {opt.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSwap}
          className="mb-0.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-white hover:text-blue-600 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-sky-400"
          title="Đảo chiều tiền tệ"
          aria-label="Đảo chiều tiền tệ"
        >
          ⇄
        </button>

        <div>
          <label
            htmlFor="currency-to"
            className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400"
          >
            Đến
          </label>
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950/70">
            <CurrencyFlag code={toCurrency} />
            <select
              id="currency-to"
              value={toCurrency}
              onChange={(e) => {
                setLoading(true);
                setToCurrency(e.target.value);
              }}
              className="w-full bg-transparent text-xs font-semibold text-slate-900 outline-none dark:text-slate-100"
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option
                  key={opt.code}
                  value={opt.code}
                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                >
                  {opt.code} · {opt.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Quick amount input & converted result */}
      <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex items-center gap-2">
          <label htmlFor="currency-amount" className="sr-only">
            Số tiền cần đổi
          </label>
          <input
            id="currency-amount"
            type="number"
            min="0"
            step="any"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder="Nhập số tiền..."
            className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-sky-400"
          />
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {fromCurrency} =
          </span>
          <div className="min-w-0 flex-1 text-right">
            {loading && !rateData ? (
              <span className="text-xs text-slate-400">Đang tải...</span>
            ) : convertedAmount !== null ? (
              <span className="text-base font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                {formatCurrencyValue(convertedAmount, toCurrency)} {toCurrency}
              </span>
            ) : (
              <span className="text-xs text-slate-400">--</span>
            )}
          </div>
        </div>

        {rateData && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CurrencyFlag code={rateData.base} className="h-3 w-4 rounded-[1px]" />
              <span>1 {rateData.base} =</span>
              <CurrencyFlag code={rateData.target} className="h-3 w-4 rounded-[1px]" />
              <strong className="text-slate-700 dark:text-slate-200">
                {formatRateValue(rateData.rate)} {rateData.target}
              </strong>
            </span>
            <span>
              Cập nhật:{" "}
              {new Date(rateData.fetchedAt).toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
