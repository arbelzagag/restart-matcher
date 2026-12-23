import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { ComeBackPool } from "@/components/admin/ComeBackPool";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/come-back")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "לחזור אליהם — RESTART" }] }),
  component: ComeBackPage,
});

function ComeBackPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <ComeBackPool />
    </AppLayout>
  );
}
