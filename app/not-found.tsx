import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";

export default function NotFoundPage() {
  return (
    <AppShell>
      <section className="flex flex-1 flex-col items-start justify-center gap-4 py-12">
        <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
          404
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Không tìm thấy trang
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Đường dẫn bạn yêu cầu không tồn tại hoặc đã được di chuyển.
        </p>
        <Link
          href="/"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400"
        >
          Về trang chủ
        </Link>
      </section>
    </AppShell>
  );
}
