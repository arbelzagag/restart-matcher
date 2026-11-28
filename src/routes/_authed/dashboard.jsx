import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { AdminHome } from "@/components/admin/AdminHome";
import { adminNav } from "@/lib/nav";

export const Route = createFileRoute("/_authed/dashboard")({
  head: () => ({ meta: [{ title: "לוח ראשי — RESTART" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" userName="ניר" area="אזור הניהול">
      <AdminHome />
    </AppLayout>
  );
}