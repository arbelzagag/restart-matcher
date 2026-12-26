import { topicLine, topicText } from "@/lib/topic-label";

import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { formatDate, formatMoney } from "@/lib/lecturer-format";
import { useLectureDetails } from "@/lib/lecture-details-context";

const FILTERS = [
  { key: "all", label: "הכול" },
  { key: "performed", label: "התקיימו" },
  { key: "cancelled", label: "בוטלו" },
  { key: "not_held", label: "לא התקיימו" },
  { key: "scheduled", label: "מתוכננות" },
];

// צבעים סמנטיים מקובלים: ירוק = הצלחה, אדום = ביטול, אפור = ניטרלי, כחול = מתוכנן.
const STATUS_STYLE = {
  performed: { badge: "bg-emerald-50 text-emerald-800 ring-emerald-200", dot: "bg-emerald-500" },
  cancelled: { badge: "bg-red-50 text-red-800 ring-red-200", dot: "bg-red-500" },
  not_held: { badge: "bg-slate-100 text-slate-700 ring-slate-200", dot: "bg-slate-400" },
  scheduled: { badge: "bg-blue-50 text-blue-800 ring-blue-200", dot: "bg-blue-500" },
};

function StatusBadge({ item }) {
  const style = STATUS_STYLE[item.statusKey] || STATUS_STYLE.not_held;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden />
      {item.statusLabel}
    </span>
  );
}

// פאנל היסטוריית הרצאות של מרצה — מקבל את הפריטים המחושבים בשרת.
// showFee — עמודת השכר מוצגת רק בצד האדמין; בממשק המרצה אין שום נתון כספי.
export function LecturerHistoryPanel({ lectures = [], showFee = false }) {
  const [filter, setFilter] = useState("all");
  const navigate = useNavigate();
  // באזור המרצה — חלון ״פרטי ההרצאה״ (קודם הלחיצה הובילה לעמוד ניהול שהמרצה חסום ממנו).
  // באדמין (מחוץ לספק של אזור המרצה) — כמו קודם: מעבר לעמוד הפנייה.
  const openLecture = useLectureDetails();
  const openLead = (l) => (openLecture ? openLecture(l.id, l) : navigate({ to: `/opportunities/${l.id}` }));

  const counts = useMemo(() => {
    const c = { all: lectures.length };
    lectures.forEach((l) => { c[l.statusKey] = (c[l.statusKey] || 0) + 1; });
    return c;
  }, [lectures]);

  const shown = filter === "all" ? lectures : lectures.filter((l) => l.statusKey === filter);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-4 py-2 text-xs font-medium ring-1 transition-colors ${
              filter === f.key
                ? "bg-primary text-primary-foreground ring-primary"
                : "bg-card text-foreground/75 ring-border hover:bg-accent"
            }`}
          >
            {f.key !== "all" && (
              <span
                className={`ml-1.5 inline-block h-1.5 w-1.5 rounded-full ${
                  filter === f.key ? "bg-primary-foreground" : STATUS_STYLE[f.key].dot
                }`}
                aria-hidden
              />
            )}
            {f.label}
            <span className="mr-1.5 opacity-70">{counts[f.key] || 0}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          אין הרצאות להצגה בסינון הזה
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-xl border border-border bg-card shadow-sm md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-start font-medium">תאריך</th>
                  <th className="px-4 py-3 text-start font-medium">ארגון</th>
                  <th className="px-4 py-3 text-start font-medium">נושא</th>
                  <th className="px-4 py-3 text-start font-medium">מיקום</th>
                  <th className="px-4 py-3 text-center font-medium">סטטוס</th>
                  {showFee && <th className="px-4 py-3 text-start font-medium">השכר שלי</th>}
                </tr>
              </thead>
              <tbody>
                {shown.map((l) => (
                  <tr
                    key={l.id}
                    onClick={() => openLead(l)}
                    className="cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-accent/60"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-foreground/80">
                      <span>{formatDate(l.date)}</span>
                      {l.time && <span className="text-muted-foreground"> · {l.time}</span>}
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">{l.org || "—"}</td>
                    <td className="px-4 py-3 text-foreground/80">{topicText(l.topic)}</td>
                    <td className="px-4 py-3 text-foreground/80">{l.location || "—"}</td>
                    <td className="px-4 py-3 text-center"><StatusBadge item={l} /></td>
                    {showFee && <td className="whitespace-nowrap px-4 py-3 font-semibold text-primary">{formatMoney(l.fee)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2 md:hidden">
            {shown.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => openLead(l)}
                className="w-full rounded-xl border border-border bg-card p-4 text-right shadow-sm transition-colors hover:bg-accent/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-foreground">{l.org || "—"}</div>
                    <div className="truncate text-xs text-muted-foreground">{topicLine(l.topic)}</div>
                  </div>
                  <StatusBadge item={l} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span>{formatDate(l.date)}{l.time ? ` · ${l.time}` : ""}</span>
                  {l.location ? <span>{l.location}</span> : null}
                </div>
                {showFee && <div className="mt-2 text-sm font-semibold text-primary">{formatMoney(l.fee)}</div>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default LecturerHistoryPanel;