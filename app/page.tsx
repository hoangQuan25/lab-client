import { AppShell } from "@/components/layout/app-shell";
import { BookmarkWorkspace } from "@/features/bookmarks/bookmark-workspace";

export default function HomePage() {
  return (
    <AppShell>
      <BookmarkWorkspace />
    </AppShell>
  );
}
