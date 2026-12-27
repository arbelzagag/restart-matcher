import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import LecturesPage from "@/components/admin/lectures/LecturesPage";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

// ״לוח הרצאות״ בניהול — יומן חודשי (ברירת המחדל) וארכיון של ההרצאות. לאדמין בלבד.
// ?status=held|completed|cancelled — פותח את הארכיון מסונן (למשל מהקישור בשלב ״הרצאות שהתקיימו״ בלוח הראשי); המסך מסיר את הפרמטר מיד.
const ENTRY_STATUS = ["held", "completed", "cancelled"];
export const Route = createFileRoute("/_authed/lectures")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  validateSearch: (search) => (ENTRY_STATUS.includes(search.status) ? { status: search.status } : {}),
  head: () => ({ meta: [{ title: "לוח הרצאות — RESTART" }] }),
  component: LecturesRoute,
});

function LecturesRoute() {
  const { status } = Route.useSearch();
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <LecturesPage initialStatus={status} />
    </AppLayout>
  );
}
