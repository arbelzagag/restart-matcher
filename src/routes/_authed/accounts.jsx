import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { MondaySyncBar } from "@/components/admin/MondaySyncBar";
import { AccountsList } from "@/components/admin/accounts/AccountsList";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/accounts")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "לקוחות — RESTART" }] }),
  component: AccountsPage,
});

function AccountsPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <MondaySyncBar boards={["customers"]} />
      <AccountsList />
    </AppLayout>
  );
}