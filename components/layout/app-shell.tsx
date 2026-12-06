"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { status, user, authMode, signOut } = useAuth();

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b border-sky-200/80 bg-white/85 backdrop-blur dark:border-slate-800 dark:bg-slate-950/85">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-blue-700 dark:text-sky-300"
            >
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500"
              />
              <span>Personal Life Hub</span>
            </Link>
            {authMode === "mock" && (
              <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[11px] font-medium text-blue-800 dark:bg-sky-950 dark:text-sky-300">
                Mock Auth
              </span>
            )}
          </div>

          <nav className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
            {status === "loading" && (
              <span className="text-xs text-slate-400">
                Đang kiểm tra phiên...
              </span>
            )}

            {status === "authenticated" && user && (
              <>
                <span className="hidden text-xs text-slate-600 sm:inline dark:text-slate-300">
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-sky-700 dark:hover:bg-slate-800"
                >
                  Đăng xuất
                </button>
              </>
            )}

            {status === "unauthenticated" && (
              <>
                <Link
                  href="/login"
                  className="transition-colors hover:text-blue-600 dark:hover:text-sky-300"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  className="rounded-md bg-blue-600 px-3 py-1.5 font-medium text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400"
                >
                  Đăng ký
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
