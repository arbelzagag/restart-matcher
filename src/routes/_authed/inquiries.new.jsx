import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import InquiryWorkspace from "@/components/admin/inquiry/InquiryWorkspace";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/inquiries/new")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "פנייה חדשה — RESTART" }] }),
  component: NewInquiryPage,
});

function NewInquiryPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <InquiryWorkspace />
    </AppLayout>
  );
}