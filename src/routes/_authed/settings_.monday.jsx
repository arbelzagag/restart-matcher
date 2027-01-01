// ── "סנכרון עם Monday · מצב ובעיות": השבתה והפעלה, מה לא הסתנכרן, ופריטים חדשים מ-Monday. למנהל בלבד. ──
// באותו מבנה של עמודי ההגדרות המתוכננים (settings_.values): כשעמוד /settings ייכנס, מוסיפים בו כרטיס שמקשר לכאן.
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import MondayStatusPage from "@/components/admin/settings/MondayStatusPage";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/settings_/monday")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "סנכרון עם Monday — RESTART" }] }),
  component: MondayStatusRoute,
});

function MondayStatusRoute() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <MondayStatusPage />
    </AppLayout>
  );
}
