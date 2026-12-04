import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { AdminLecturerProfile } from "@/components/admin/AdminLecturerProfile";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/lecturers_/$lecturerId")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "פרופיל מרצה — RESTART" }] }),
  component: LecturerProfileRoute,
});

function LecturerProfileRoute() {
  const { lecturerId } = Route.useParams();
  return (
    <AppLayout navItems={adminNav()} role="אדמין" userName="ניר" area="אזור הניהול">
      <AdminLecturerProfile lecturerId={lecturerId} />
    </AppLayout>
  );
}