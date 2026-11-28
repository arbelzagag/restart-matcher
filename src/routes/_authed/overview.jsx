import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Overview } from "@/components/admin/Overview";
import { adminNav } from "@/lib/nav";

export const Route = createFileRoute("/_authed/overview")({
  head: () => ({ meta: [{ title: "מבט על — RESTART" }] }),
  component: OverviewPage,
});

function OverviewPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" userName="ניר" area="אזור הניהול">
      <Overview />
    </AppLayout>
  );
}