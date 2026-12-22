import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { AccountDetail } from "@/components/admin/accounts/AccountDetail";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/accounts_/$accountId")({
  beforeLoad: requireAdminRoute,
  // from — העמוד שממנו נכנסו לכרטיס (פנייה, לוח), לכפתור החזרה. רק נתיב פנימי באתר.
  validateSearch: (search) =>
    typeof search.from === "string" && search.from.startsWith("/") && !search.from.startsWith("//") ? { from: search.from.slice(0, 200) } : {},
  ssr: false,
  head: () => ({ meta: [{ title: "כרטיס לקוח — RESTART" }] }),
  component: AccountDetailPage,
});

function AccountDetailPage() {
  const { accountId } = Route.useParams();
  const { from } = Route.useSearch();
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <AccountDetail accountId={accountId} from={from} />
    </AppLayout>
  );
}