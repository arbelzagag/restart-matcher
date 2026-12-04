import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { ClientProfile } from "@/components/admin/ClientProfile";
import { useOpportunity, useOpportunityStore } from "@/lib/opportunityStore";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/opportunities/$id")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "תיק לקוח — RESTART" }] }),
  component: OpportunityPage,
});

function OpportunityPage() {
  const { id } = Route.useParams();
  const opportunity = useOpportunity(id);
  const { updateOpportunity } = useOpportunityStore();
  return (
    <AppLayout navItems={adminNav()} role="אדמין" userName="ניר" area="אזור הניהול">
      <ClientProfile opportunity={opportunity} onUpdate={updateOpportunity} />
    </AppLayout>
  );
}