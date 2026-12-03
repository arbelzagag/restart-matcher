import { createFileRoute, redirect } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { AdminHome } from "@/components/admin/AdminHome";
import { adminNav } from "@/lib/nav";

export const Route = createFileRoute("/_authed/dashboard")({
  // מי שאינו אדמין (מרצה שהצטרף בהזמנה) מגיע לאזור המרצה.
  beforeLoad: ({ context }) => {
    if (context.user?.role !== "admin") throw redirect({ to: "/lecturer" });
  },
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