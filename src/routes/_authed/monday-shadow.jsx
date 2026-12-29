// ── כלי פיתוח: דוח צל. קריאה בלבד. ──
// עמוד למנהל בלבד, בלי קישור בתפריט: נכנסים בכתובת /monday-shadow.
// מתחת לדוח: קישור ראשוני (כותב רק את עמודת base44 בבורדי test_sync), דחיפה מ-Base44 ל-Monday (test_sync בלבד),
// יישור מ-Monday ל-Base44 (משלים שדות ריקים ויוצר רשומות, test_sync בלבד), סנכרון שוטף (חלק 4, בכפתור, test_sync בלבד),
// בדיקה לפני מחיקה, ומצב ה-webhook מ-Monday.
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { DeleteCheckCard } from "@/components/admin/DeleteCheckCard";
import { MondayFromItemsCard } from "@/components/admin/MondayFromItemsCard";
import { MondayLinkCard } from "@/components/admin/MondayLinkCard";
import { MondayPullCard } from "@/components/admin/MondayPullCard";
import { MondayPushCard } from "@/components/admin/MondayPushCard";
import { MondayShadowView } from "@/components/admin/MondayShadowView";
import { MondaySyncCard } from "@/components/admin/MondaySyncCard";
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
      <MondayFromItemsCard />
      <MondayLinkCard />
      <MondayPushCard />
      <MondayPullCard />
      <MondaySyncCard />
      <DeleteCheckCard />
      <MondayWebhookCard />
    </AppLayout>
  );
}
