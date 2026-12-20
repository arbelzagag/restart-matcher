import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import LecturesPage from "@/components/admin/lectures/LecturesPage";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";
import { STATUS_KEYS } from "@/lib/lectures";

// ״לוח הרצאות״ בניהול — כל ההרצאות (מתוכננות ושהתקיימו) ברשימה או ביומן חודשי. לאדמין בלבד.
// ?status=held|planned — כניסה מסוננת (למשל מהקישור בשלב ״הרצאות שהתקיימו״ בלוח הראשי); המסך מסיר את הפרמטר מיד.
export const Route = createFileRoute("/_authed/lectures")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  validateSearch: (search) => (STATUS_KEYS.includes(search.status) && search.status !== "all" ? { status: search.status } : {}),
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
