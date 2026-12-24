import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { MondaySyncBar } from "@/components/admin/MondaySyncBar";
import { AdminLecturerProfile } from "@/components/admin/AdminLecturerProfile";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/lecturers_/$lecturerId")({
  beforeLoad: requireAdminRoute,
  // from — העמוד שממנו נכנסו לכרטיס (לוח, פנייה, לקוח), לכפתור החזרה. רק נתיב פנימי באתר.
  validateSearch: (search) =>
    typeof search.from === "string" && search.from.startsWith("/") && !search.from.startsWith("//") ? { from: search.from.slice(0, 200) } : {},
  ssr: false,
  head: () => ({ meta: [{ title: "פרופיל מרצה — RESTART" }] }),
  component: LecturerProfileRoute,
});

function LecturerProfileRoute() {
  const { lecturerId } = Route.useParams();
  const { from } = Route.useSearch();
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <MondaySyncBar record={{ entity: "Lecturer", id: lecturerId }} />
      <AdminLecturerProfile lecturerId={lecturerId} from={from} />
    </AppLayout>
  );
}