// ── כלי פיתוח: דוח צל. קריאה בלבד. ──
// עמוד למנהל בלבד, בלי קישור בתפריט: נכנסים בכתובת /monday-shadow.
// מתחת לדוח: בדיקה לפני מחיקה (גם היא קריאה בלבד), ומצב ה-webhook מ-Monday.
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { DeleteCheckCard } from "@/components/admin/DeleteCheckCard";
import { MondayShadowView } from "@/components/admin/MondayShadowView";
import { MondayWebhookCard } from "@/components/admin/MondayWebhookCard";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/monday-shadow")({
  beforeLoad: requireAdminRoute,
  head: () => ({ meta: [{ title: "דוח צל — RESTART" }] }),
  component: MondayShadowPage,
});

function MondayShadowPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <MondayShadowView />
      <DeleteCheckCard />
      <MondayWebhookCard />
    </AppLayout>
  );
}
