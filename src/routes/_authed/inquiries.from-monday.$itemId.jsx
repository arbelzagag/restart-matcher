// פנייה חדשה מפריט ב-Monday ("צור באפליקציה", שלב 2, החלטה 18): הטופס "פנייה חדשה" הרגיל, מלא מהפריט.
// בשמירה הפריט מקושר לפנייה החדשה, ולא נוצר פריט נוסף. פריט שכבר מקושר או שלא נמצא — אין טופס.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CircleAlert, Info, Loader2 } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import InquiryWorkspace from "@/components/admin/inquiry/InquiryWorkspace";
import { mondayItemDraft } from "@/lib/monday-auto-fns";
import { errorText } from "@/lib/monday/ui-errors";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

const BOARD = "sales";

export const Route = createFileRoute("/_authed/inquiries/from-monday/$itemId")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "פנייה מפריט ב-Monday — RESTART" }] }),
  component: FromMondayPage,
});

function Back() {
  return (
    <Link to="/settings/monday" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
      <ArrowRight className="size-4" aria-hidden />
      לרשימת הפריטים החדשים
    </Link>
  );
}

function FromMondayPage() {
  const { itemId } = Route.useParams();
  const draft = useQuery({
    queryKey: ["monday-item-draft", itemId],
    queryFn: () => mondayItemDraft({ data: { board: BOARD, itemId } }),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  const d = draft.data;
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      {draft.isLoading ? (
        <p className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          קורא את הפריט מ-Monday…
        </p>
      ) : draft.error || !d?.ok ? (
        <div className="space-y-3 p-4">
          <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {draft.error ? errorText(draft.error) : d?.error || "הפריט לא נקרא"}
          </p>
          <Back />
        </div>
      ) : (
        <>
          <div className="mx-4 mt-4 space-y-1 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-950">
            <p className="flex items-start gap-2">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                הטופס מולא מהפריט "{d.name}" בבורד המכירות. בשמירה הפריט יקושר לפנייה החדשה, ולא ייווצר פריט נוסף. מה שיש רק בפריט (למשל מטרת
                האירוע) נכנס לפנייה אחרי השמירה.
              </span>
            </p>
            {d.missing.length > 0 && <p className="ps-6 text-amber-800">בפריט חסר: {d.missing.join(", ")}.</p>}
          </div>
          <InquiryWorkspace prefill={d.form} monday={{ board: BOARD, itemId: d.itemId }} />
        </>
      )}
    </AppLayout>
  );
}
