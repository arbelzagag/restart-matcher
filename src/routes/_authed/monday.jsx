import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { MondayIntegration } from "@/components/admin/MondayIntegration";
import { adminNav } from "@/lib/nav";

export const Route = createFileRoute("/_authed/monday")({
  ssr: false,
  head: () => ({ meta: [{ title: "חיבור ל־Monday — RESTART" }] }),
  component: MondayPage,
});

function MondayPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" userName="ניר">
      <MondayIntegration />
    </AppLayout>
  );
}