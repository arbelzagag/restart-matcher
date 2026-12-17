import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { AdminLecturerProfile } from "@/components/admin/AdminLecturerProfile";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/lecturers_/$lecturerId")({
  beforeLoad: requireAdminRoute,
  // from — מזהה הפנייה שממנה נכנסו לכרטיס (מרשימות המרצים בפנייה), לכפתור ״חזרה לפנייה״.
  validateSearch: (search) => (typeof search.from === "string" && search.from ? { from: search.from.slice(0, 64) } : {}),
  ssr: false,
  head: () => ({ meta: [{ title: "פרופיל מרצה — RESTART" }] }),
  component: LecturerProfileRoute,
});

function LecturerProfileRoute() {
  const { lecturerId } = Route.useParams();
  const { from } = Route.useSearch();
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <AdminLecturerProfile lecturerId={lecturerId} fromInquiry={from} />
    </AppLayout>
  );
}