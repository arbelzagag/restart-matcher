import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { ActivityLogPage } from "@/components/admin/activity/ActivityLogPage";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/activity")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "יומן פעילות — RESTART" }] }),
  component: ActivityPage,
});

function ActivityPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <ActivityLogPage />
    </AppLayout>
  );
}
