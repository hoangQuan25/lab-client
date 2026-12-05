import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";

export default function NotFoundPage() {
  return (
    <AppShell>
      <section className="flex flex-1 flex-col items-start justify-center gap-4 py-12">
        <p className="text-sm font-medium text-zinc-500">404</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Không tìm thấy trang
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Đường dẫn bạn yêu cầu không tồn tại hoặc đã được di chuyển.
        </p>
        <Link
          href="/"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          Về trang chủ
        </Link>
      </section>
    </AppShell>
  );
}
