import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { listMyLectures, listMyLectureHistory } from "@/lib/view-fns";
import { PageShell } from "@/components/PageShell";
import { UpcomingLectureRow } from "@/components/lecturer/UpcomingLectureRow";
import { FeaturedLectureCard } from "@/components/lecturer/FeaturedLectureCard";
import { LecturerHistoryPanel } from "@/components/lecturer/LecturerHistoryPanel";
import PendingApprovalSection from "@/components/lecturer/PendingApprovalSection";
import { useMyCalendar } from "@/lib/use-my-calendar";

const SUBTITLE = "ההרצאות המתוכננות שלך והיסטוריית ההרצאות";

// כל ההרצאות של המרצה במקום אחד: מתוכננות והיסטוריה מלאה.
export function MyLectures() {
  const [data, setData] = useState(null);
  const [history, setHistory] = useState(null);
  const calendar = useMyCalendar();

  const reload = () => listMyLectures().then(setData);
  useEffect(() => {
    listMyLectures().then(setData);
    listMyLectureHistory().then((rows) => setHistory(rows || []));
  }, []);

  const upcoming = useMemo(
    () => [...(data?.upcoming || [])].sort((a, b) => String(a.date).localeCompare(String(b.date))),
    [data]
  );

  if (!data || !history) {
    return (
      <PageShell title="ההרצאות שלי" subtitle={SUBTITLE}>
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /><span className="mr-2 text-sm">טוען…</span>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title="ההרצאות שלי" subtitle={SUBTITLE}>
      <PendingApprovalSection events={calendar} />

      <section className="mb-8">
        <h2 className="mb-4 text-sm font-semibold text-foreground">הרצאות מתוכננות</h2>
        {upcoming.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            אין הרצאות מאושרות כרגע
          </div>
        ) : (
          <div className="space-y-2">
            <div className="mb-4">
              <FeaturedLectureCard lecture={upcoming[0]} onChanged={reload} />
            </div>
            {upcoming.slice(1).map((u) => (
              <UpcomingLectureRow key={u.id} lecture={u} onChanged={reload} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-sm font-semibold text-foreground">היסטוריית הרצאות</h2>
        <LecturerHistoryPanel lectures={history} />
      </section>
    </PageShell>
  );
}

export default MyLectures;