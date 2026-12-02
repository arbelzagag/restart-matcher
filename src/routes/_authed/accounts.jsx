import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { AccountsList } from "@/components/admin/accounts/AccountsList";
import { adminNav } from "@/lib/nav";

export const Route = createFileRoute("/_authed/accounts")({
  ssr: false,
  head: () => ({ meta: [{ title: "לקוחות — RESTART" }] }),
  component: AccountsPage,
});

function AccountsPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" userName="ניר" area="אזור הניהול">
      <AccountsList />
    </AppLayout>
  );
}