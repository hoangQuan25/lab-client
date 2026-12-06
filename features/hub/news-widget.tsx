"use client";

import { useEffect, useState } from "react";
import { getNews } from "@/lib/api/news";
import { isSafeHttpUrl } from "@/lib/validation/calendar";
import type { NewsArticle, NewsTopic } from "@/types";

const DEFAULT_TOPICS: NewsTopic[] = [
  { key: "vn", label: "Tin Việt Nam" },
  { key: "finance", label: "Tài chính" },
  { key: "sports", label: "Thể thao" },
  { key: "ai", label: "AI" },
  { key: "security", label: "Hack & Bảo mật" },
  { key: "game", label: "Game" },
];

function formatRelativeTime(pubDate: string | null): string {
  if (!pubDate) return "Mới cập nhật";
  const timestamp = Date.parse(pubDate);
  if (Number.isNaN(timestamp)) return "Mới cập nhật";

  const diffMinutes = Math.max(
    0,
    Math.floor((Date.now() - timestamp) / 60000),
  );
  if (diffMinutes < 1) return "Vừa xong";
  if (diffMinutes < 60) return `${diffMinutes} phút trước`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Hôm qua";
  if (diffDays < 7) return `${diffDays} ngày trước`;

  return new Date(timestamp).toLocaleDateString("vi-VN");
}

function getFaviconUrl(articleLink: string): string | null {
  if (!isSafeHttpUrl(articleLink)) {
    return null;
  }
  try {
    const hostname = new URL(articleLink).hostname;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=32`;
  } catch {
    return null;
  }
}

function ArticleFavicon({ link, source }: { link: string; source: string }) {
  const [failed, setFailed] = useState(false);
  const faviconUrl = getFaviconUrl(link);

  if (!faviconUrl || failed) {
    return (
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-emerald-500/15 text-[9px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
      >
        {source.trim().charAt(0).toUpperCase() || "N"}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={faviconUrl}
      alt=""
      width={16}
      height={16}
      loading="lazy"
      onError={() => setFailed(true)}
      className="mt-0.5 h-4 w-4 shrink-0 rounded-xs bg-white/80 object-contain dark:bg-slate-800/80"
    />
  );
}

export function NewsWidget() {
  const [selectedTopic, setSelectedTopic] = useState("vn");
  const [topics, setTopics] = useState<NewsTopic[]>(DEFAULT_TOPICS);
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      try {
        const res = await getNews(
          { topic: selectedTopic, limit: 10, random: true },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        if (res.topics && res.topics.length > 0) {
          setTopics(res.topics);
        }
        setArticles(res.articles ?? []);
        setErrorMessage(null);
      } catch (err) {
        if (controller.signal.aborted) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Không thể tải bảng tin.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void load();
    return () => controller.abort();
  }, [selectedTopic, refreshNonce]);

  function handleSelectTopic(topicKey: string) {
    setLoading(true);
    setErrorMessage(null);
    setSelectedTopic(topicKey);
  }

  function handleRefresh() {
    setLoading(true);
    setErrorMessage(null);
    setRefreshNonce((n) => n + 1);
  }

  return (
    <section className="flex flex-1 flex-col rounded-2xl border border-sky-200/80 bg-white/85 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/75">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Tin tức tổng hợp
          </h2>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleRefresh}
          className="rounded-md border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-medium text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
        >
          {loading ? "Đang tải..." : "↻ Cập nhật"}
        </button>
      </div>

      {/* Topic Selector */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {topics.map((topic) => {
          const active = topic.key === selectedTopic;
          return (
            <button
              key={topic.key}
              type="button"
              onClick={() => handleSelectTopic(topic.key)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                active
                  ? "bg-blue-600 text-white shadow-xs dark:bg-sky-600"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-300 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-sky-700 dark:hover:text-sky-300"
              }`}
            >
              {topic.label}
            </button>
          );
        })}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
        >
          {errorMessage}
        </div>
      )}

      {!loading && !errorMessage && articles.length === 0 && (
        <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Hiện chưa có bài viết nào từ nguồn RSS của chủ đề này.
        </div>
      )}

      <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {articles.map((article) => {
          const safeUrl = isSafeHttpUrl(article.link) ? article.link : "#";
          return (
            <li key={article.link} className="py-2.5 first:pt-1 last:pb-0">
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-2.5"
              >
                <ArticleFavicon link={article.link} source={article.source} />
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="line-clamp-2 text-xs font-medium leading-relaxed text-slate-800 transition-colors group-hover:text-blue-600 dark:text-slate-200 dark:group-hover:text-sky-300">
                    {article.title}
                  </h3>
                  <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                    <span className="truncate font-medium text-emerald-700 dark:text-emerald-400">
                      {article.source}
                    </span>
                    <span className="shrink-0">
                      {formatRelativeTime(article.pubDate)}
                    </span>
                  </div>
                </div>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
