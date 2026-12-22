import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import InquiryWorkspace from "@/components/admin/inquiry/InquiryWorkspace";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/inquiries/new")({
  beforeLoad: requireAdminRoute,
  // ?account=<id> — פנייה חדשה מכרטיס לקוח קיים (ארגון או לקוח פרטי).
  validateSearch: (search) => ({ account: typeof search.account === "string" && search.account.length <= 64 ? search.account : undefined }),
  ssr: false,
  head: () => ({ meta: [{ title: "פנייה חדשה — RESTART" }] }),
  component: NewInquiryPage,
});

function NewInquiryPage() {
  const { account } = Route.useSearch();
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <InquiryWorkspace key={account || "new"} presetAccountId={account} />
    </AppLayout>
  );
}