import { useMemo, useState } from "react";
import { myPerformedLectures, myUpcomingLectures } from "@/lib/sample-data";
import { parseDate } from "@/lib/lecturer-format";
import { PaySummary } from "@/components/lecturer/PaySummary";
import { PerformedLecturesTable } from "@/components/lecturer/PerformedLecturesTable";
import { UpcomingLectureRow } from "@/components/lecturer/UpcomingLectureRow";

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
  }, [range, from, to]);

  return (
    <div className="mx-auto max-w-5xl px-6 py-6">
      <h1 className="mb-1 text-2xl font-semibold text-foreground">ההרצאות והשכר שלי</h1>
      <p className="mb-6 text-sm text-muted-foreground">כל מה שאושר לך, מה שכבר ביצעת ומה שכבר שולם</p>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-foreground">הרצאות שאושרו ומתקרבות</h2>
        {myUpcomingLectures.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
            אין הרצאות מאושרות כרגע
          </div>
        ) : (
          <div className="space-y-2">
            {myUpcomingLectures.map((u) => (
              <UpcomingLectureRow key={u.id} lecture={u} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-foreground">ההרצאות שביצעתי</h2>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ring-1 transition-colors ${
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
                className="rounded-lg border border-input bg-card px-3 py-1.5 text-sm outline-none focus:border-primary"
              />
              <span className="text-muted-foreground">עד</span>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="rounded-lg border border-input bg-card px-3 py-1.5 text-sm outline-none focus:border-primary"
              />
            </div>
          )}
        </div>

        <div className="mb-4">
          <PaySummary lectures={filtered} />
        </div>

        <PerformedLecturesTable lectures={filtered} />

        <p className="mt-3 text-xs text-muted-foreground">
          מוצג רק השכר האישי שלך. התשלום מתקבל בחודש שאחרי ביצוע ההרצאות.
        </p>
      </section>
    </div>
  );
}

export default MyLectures;