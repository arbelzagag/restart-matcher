import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { ClientProfile } from "@/components/admin/ClientProfile";
import { opportunityById } from "@/lib/sample-data";
import { adminNav } from "@/lib/nav";

export const Route = createFileRoute("/_authed/opportunities/$id")({
  ssr: false,
  head: () => ({ meta: [{ title: "תיק לקוח — RESTART" }] }),
  component: OpportunityPage,
});

function OpportunityPage() {
  const { id } = Route.useParams();
  const opportunity = opportunityById(id);
  return (
    <AppLayout navItems={adminNav()} role="אדמין" userName="ניר">
      <ClientProfile opportunity={opportunity} />
    </AppLayout>
  );
}