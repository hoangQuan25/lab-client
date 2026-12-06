import { AppShell } from "@/components/layout/app-shell";
import { HubWorkspace } from "@/features/hub/hub-workspace";

export default function HomePage() {
  return (
    <AppShell>
      <HubWorkspace />
    </AppShell>
  );
}
