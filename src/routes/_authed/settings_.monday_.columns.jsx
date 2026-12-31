// ── "סנכרון עם Monday · עמודות לעריכה": אילו עמודות אפשר לערוך גם ב-Monday. למנהל בלבד. ──
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import MondayColumnsPage from "@/components/admin/settings/MondayColumnsPage";
import { getMondayColumns } from "@/lib/monday-columns-fns";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/settings_/monday_/columns")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  loader: () => getMondayColumns(),
  head: () => ({ meta: [{ title: "עמודות לעריכה ב-Monday — RESTART" }] }),
  component: MondayColumnsRoute,
});

function MondayColumnsRoute() {
  const initial = Route.useLoaderData();
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <MondayColumnsPage initial={initial} />
    </AppLayout>
  );
}
