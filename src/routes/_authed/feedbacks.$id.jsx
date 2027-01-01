import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2, MessageSquareX } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { AppLayout } from "@/components/AppLayout";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

// הקישור מבורד "משובים" ב-Monday (עמודת base44). אין עמוד למשוב — מועברים לפנייה שלו, ושם "משוב הלקוח".
export const Route = createFileRoute("/_authed/feedbacks/$id")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "משוב — RESTART" }] }),
  component: FeedbackRedirectPage,
});

function FeedbackRedirectPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let alive = true;
    base44.entities.LectureFeedback.get(id).catch(() => null).then((f) => {
      if (!alive) return;
      if (f?.opportunity_id) navigate({ to: "/inquiries/$id", params: { id: f.opportunity_id }, replace: true });
      else setMissing(true);
    });
    return () => {
      alive = false;
    };
  }, [id, navigate]);

  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      {!missing ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : (
        <div className="mx-auto max-w-md space-y-3 py-16 text-center">
          <MessageSquareX className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-semibold text-foreground">המשוב לא נמצא</p>
        </div>
      )}
    </AppLayout>
  );
}
