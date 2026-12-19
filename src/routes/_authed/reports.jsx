import { createFileRoute } from "@tanstack/react-router";
import { requireAdminRoute } from "@/lib/route-guards";
import { AppLayout } from "@/components/AppLayout";
import ReportsScreen from "@/components/admin/reports/ReportsScreen";
import { adminNav } from "@/lib/nav";

export const Route = createFileRoute("/_authed/reports")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "דוחות — RESTART" }] }),
  component: ReportsPage,
});

function ReportsPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <ReportsScreen />
    </AppLayout>
  );
}
