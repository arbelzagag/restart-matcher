import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { MondaySyncBar } from "@/components/admin/MondaySyncBar";
import { AccountDetail } from "@/components/admin/accounts/AccountDetail";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/accounts_/$accountId")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "כרטיס לקוח — RESTART" }] }),
  component: AccountDetailPage,
});

function AccountDetailPage() {
  const { accountId } = Route.useParams();
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <MondaySyncBar record={{ entity: "Account", id: accountId }} />
      <AccountDetail accountId={accountId} />
    </AppLayout>
  );
}