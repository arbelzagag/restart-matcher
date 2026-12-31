// ── "סנכרון עם Monday": אילו עמודות אפשר לערוך גם ב-Monday. למנהל בלבד. ──
// באותו מבנה של עמודי ההגדרות המתוכננים (settings_.values): כשעמוד /settings ייכנס, מוסיפים בו כרטיס שמקשר לכאן.
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import MondayColumnsPage from "@/components/admin/settings/MondayColumnsPage";
import { getMondayColumns } from "@/lib/monday-columns-fns";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/settings_/monday")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  loader: () => getMondayColumns(),
  head: () => ({ meta: [{ title: "סנכרון עם Monday — RESTART" }] }),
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
