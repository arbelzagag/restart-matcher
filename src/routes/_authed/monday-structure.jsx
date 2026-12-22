// ── זמני: קריאת מבנה הבורדים לצורכי פיתוח. הבראנץ' הזה נמחק אחרי שהנתונים נאספו — לא למזג ל-main. ──
// עמוד למנהל בלבד, בלי קישור בתפריט: נכנסים בכתובת /monday-structure.
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { MondayStructureView } from "@/components/admin/MondayStructureView";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/monday-structure")({
  beforeLoad: requireAdminRoute,
  head: () => ({ meta: [{ title: "מבנה הבורדים במאנדי — RESTART" }] }),
  component: MondayStructurePage,
});

function MondayStructurePage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <MondayStructureView />
    </AppLayout>
  );
}
