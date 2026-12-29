// טעינת אזור הניהול: התפריט, הכותרת והכפתור מופיעים מיד, ובמקום התוכן — שורות אפורות באותו מבנה.
import { useNavigate } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { PageShell } from "@/components/PageShell";
import { CardSkeleton, RowsSkeleton } from "@/components/Rows";
import { Skeleton } from "@/components/ui/skeleton";
import BoardToolbar from "@/components/admin/board/BoardToolbar";
import { adminNav } from "@/lib/nav";

export default function AppLoading({ pathname }) {
  const page = adminNav().find((n) => n.to === pathname.replace(/\/$/, ""));
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      {page?.to === "/dashboard" ? <BoardLoading /> : page ? (
        <PageShell title={page.label}><RowsSkeleton rows={8} size="lg" /></PageShell>
      ) : (
        <PageShell>
          <CardSkeleton lines={1} className="mb-4" />
          <div className="grid gap-4 md:grid-cols-[1fr_2fr]"><CardSkeleton lines={6} /><CardSkeleton lines={6} /></div>
        </PageShell>
      )}
    </AppLayout>
  );
}

function BoardLoading() {
  const navigate = useNavigate();
  return (
    <div className="board-cq min-h-screen bg-board-page pb-10">
      <div className="board-frame">
        <div className="board-topbar py-2 lg:pb-3.5 lg:pt-[18px]"><BoardToolbar query="" onNew={() => navigate({ to: "/inquiries/new" })} /></div>
        <div className="board-opening">
          {[0, 1, 2].map((i) => (
            <div key={i} aria-hidden="true" className="board-bubble flex min-h-[132px] flex-col items-center justify-between"><Skeleton className="h-3 w-24" /><Skeleton className="h-6 w-32" /><Skeleton className="h-3 w-40" /></div>
          ))}
        </div>
      </div>
      <div className="board-frame flex flex-col gap-5 pt-14">
        {[0, 1, 2].map((i) => <RowsSkeleton key={i} rows={3} />)}
      </div>
    </div>
  );
}
