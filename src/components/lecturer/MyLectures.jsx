import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { listMyLectures } from "@/lib/view-fns";
import { PageShell } from "@/components/PageShell";
import { parseDate } from "@/lib/lecturer-format";
import { PaySummary } from "@/components/lecturer/PaySummary";
import { PerformedLecturesTable } from "@/components/lecturer/PerformedLecturesTable";
import { UpcomingLectureRow } from "@/components/lecturer/UpcomingLectureRow";
import { FeaturedLectureCard } from "@/components/lecturer/FeaturedLectureCard";

const RANGES = [
  { key: "month", label: "חודש אחרון" },
  { key: "quarter", label: "רבעון" },
  { key: "year", label: "שנה" },
  { key: "custom", label: "טווח מותאם" },
];

export function MyLectures() {
  const [range, setRange] = useState("quarter");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [data, setData] = useState(null);
  useEffect(() => { listMyLectures().then(setData); }, []);
  const myPerformedLectures = data?.performed || [];

  const upcoming = useMemo(
    () => [...(data?.upcoming || [])].sort((a, b) => String(a.date).localeCompare(String(b.date))),
    [data]
  );

  const filtered = useMemo(() => {
    if (range === "custom") {
      const start = from ? parseDate(from) : null;
      const end = to ? parseDate(to) : new Date();
      if (!start) return myPerformedLectures;
      return myPerformedLectures.filter((l) => {
        const d = parseDate(l.date);
        return d && d >= start && d <= end;
      });
    }

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const start = new Date(now);
    if (range === "month") start.setMonth(start.getMonth() - 1);
    else if (range === "quarter") start.setMonth(start.getMonth() - 3);
    else if (range === "year") start.setFullYear(start.getFullYear() - 1);

    return myPerformedLectures.filter((l) => {
      const d = parseDate(l.date);
      return d && d >= start && d <= now;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, from, to, data]);

  if (!data) {
    return (
      <PageShell title="ההרצאות והשכר שלי">
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /><span className="mr-2 text-sm">טוען…</span>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title="ההרצאות והשכר שלי" subtitle="כל מה שאושר לך, מה שכבר ביצעת ומה שכבר שולם">

      {upcoming.length === 0 ? (
        <div className="mb-8 rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          אין הרצאות מאושרות כרגע
        </div>
      ) : (
        <>
          <section className="mb-8">
            <FeaturedLectureCard lecture={upcoming[0]} />
          </section>

          {upcoming.length > 1 && (
            <section className="mb-8">
              <h2 className="mb-4 text-sm font-semibold text-foreground">הרצאות נוספות שאושרו</h2>
              <div className="space-y-2">
                {upcoming.slice(1).map((u) => (
                  <UpcomingLectureRow key={u.id} lecture={u} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-foreground">ההרצאות שביצעתי</h2>

          <div className="flex flex-wrap items-center gap-2">
            {RANGES.map((r) => (
              <button
                key={r.key}
                onClick={() => setRange(r.key)}
                className={`rounded-full px-4 py-2 text-xs font-medium ring-1 transition-colors ${
                  range === r.key
                    ? "bg-primary text-primary-foreground ring-primary"
                    : "bg-card text-foreground/75 ring-border hover:bg-accent"
                }`}
              >
                {r.label}
              </button>
            ))}
            {range === "custom" && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="rounded-lg border border-input bg-card px-3 py-2 text-xs outline-none focus:border-primary"
                />
                <span className="text-xs text-muted-foreground">עד</span>
                <input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="rounded-lg border border-input bg-card px-3 py-2 text-xs outline-none focus:border-primary"
                />
              </div>
            )}
          </div>
        </div>

        <PaySummary lectures={filtered} />

        <div className="mt-6">
          <PerformedLecturesTable lectures={filtered} />
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          מוצג רק השכר האישי שלך. התשלום מתקבל בחודש שאחרי ביצוע ההרצאות.
        </p>
      </section>
    </PageShell>
  );
}

export default MyLectures;