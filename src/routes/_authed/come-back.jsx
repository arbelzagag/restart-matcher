import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { TreatmentViews } from "@/components/admin/TreatmentViews";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/come-back")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "מעקב לקוחות — RESTART" }] }),
  component: ComeBackPage,
});

function ComeBackPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <TreatmentViews />
    </AppLayout>
  );
}
