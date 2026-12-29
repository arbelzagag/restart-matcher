import { useEffect, useMemo, useState } from "react";
import { listMyLectures, listMyLectureHistory } from "@/lib/view-fns";
import { PageShell } from "@/components/PageShell";
import { RowsSkeleton } from "@/components/Rows";
import { UpcomingLectureRow } from "@/components/lecturer/UpcomingLectureRow";
import { FeaturedLectureCard } from "@/components/lecturer/FeaturedLectureCard";
import { LecturerHistoryPanel } from "@/components/lecturer/LecturerHistoryPanel";
import PendingApprovalSection from "@/components/lecturer/PendingApprovalSection";
import { useMyCalendar } from "@/lib/use-my-calendar";

// כל ההרצאות של המרצה במקום אחד: מתוכננות והיסטוריה מלאה.
export function MyLectures() {
  const [data, setData] = useState(null);
  const [history, setHistory] = useState(null);
  const calendar = useMyCalendar();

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
      <PageShell title="ההרצאות שלי">
        <RowsSkeleton rows={5} size="lg" head={false} />
      </PageShell>
    );
  }

  return (
    <PageShell title="ההרצאות שלי">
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
              <FeaturedLectureCard lecture={upcoming[0]} />
            </div>
            {upcoming.slice(1).map((u) => (
              <UpcomingLectureRow key={u.id} lecture={u} />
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