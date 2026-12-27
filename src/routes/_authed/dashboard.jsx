import { createFileRoute } from "@tanstack/react-router";
import { requireAdminRoute } from "@/lib/route-guards";
import { AppLayout } from "@/components/AppLayout";
import { MondaySyncBar } from "@/components/admin/MondaySyncBar";
import { DASHBOARD_SYNC_BOARDS } from "@/lib/monday/sync/config";
import { AdminHome } from "@/components/admin/AdminHome";
import { adminNav } from "@/lib/nav";

export const Route = createFileRoute("/_authed/dashboard")({
  // מי שאינו אדמין (מרצה שהצטרף בהזמנה) מגיע לאזור המרצה.
  beforeLoad: requireAdminRoute,
  head: () => ({ meta: [{ title: "לוח ראשי — RESTART" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <MondaySyncBar boards={DASHBOARD_SYNC_BOARDS} />
      <AdminHome />
    </AppLayout>
  );
}