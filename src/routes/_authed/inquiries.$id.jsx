import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { MondaySyncBar } from "@/components/admin/MondaySyncBar";
import InquiryWorkspace from "@/components/admin/inquiry/InquiryWorkspace";
import { useOpportunity } from "@/lib/opportunityStore";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/inquiries/$id")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "פנייה — RESTART" }] }),
  component: InquiryPage,
});

function InquiryPage() {
  const { id } = Route.useParams();
  const opportunity = useOpportunity(id);
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      {opportunity ? (
        <>
          <MondaySyncBar record={{ entity: "Opportunity", id: opportunity.id }} />
          <InquiryWorkspace key={opportunity.id} opportunity={opportunity} />
        </>
      ) : (
        <div className="mx-auto max-w-xl px-6 py-24 text-center">
          <h1 className="text-2xl font-bold text-foreground">הפנייה לא נמצאה</h1>
          <Link to="/dashboard" className="mt-4 inline-block text-[15px] font-semibold text-primary">חזרה ללוח הראשי</Link>
        </div>
      )}
    </AppLayout>
  );
}