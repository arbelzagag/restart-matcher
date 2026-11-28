import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { OpportunityDetail } from "@/components/admin/OpportunityDetail";
import { opportunityById } from "@/lib/sample-data";
import { adminNav } from "@/lib/nav";

export const Route = createFileRoute("/_authed/opportunities/$id")({
  ssr: false,
  head: () => ({ meta: [{ title: "הזמנה — RESTART" }] }),
  component: OpportunityPage,
});

function OpportunityPage() {
  const { id } = Route.useParams();
  const opportunity = opportunityById(id);
  return (
    <AppLayout navItems={adminNav()} role="אדמין" userName="ניר" area="אזור הניהול">
      <OpportunityDetail opportunity={opportunity} />
    </AppLayout>
  );
}