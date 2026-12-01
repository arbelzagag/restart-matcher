import { useMemo, useState } from "react";
import { Star } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/lecturer-format";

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

function Rating({ value }) {
  if (!value) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
      <span className="text-foreground">{value}</span>
    </span>
  );
}

// פאנל היסטוריית הרצאות של מרצה — מקבל את הפריטים המחושבים בשרת.
export function LecturerHistoryPanel({ lectures = [] }) {
  const [filter, setFilter] = useState("all");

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
                  <th className="px-4 py-3 text-start font-medium">נושא</th>
                  <th className="px-4 py-3 text-start font-medium">ארגון</th>
                  <th className="px-4 py-3 text-start font-medium">מיקום</th>
                  <th className="px-4 py-3 text-center font-medium">סטטוס</th>
                  <th className="px-4 py-3 text-start font-medium">השכר שלי</th>
                  <th className="px-4 py-3 text-center font-medium">דירוג</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((l) => (
                  <tr key={l.id} className="border-b border-border/60 transition-colors last:border-0 hover:bg-accent/40">
                    <td className="whitespace-nowrap px-4 py-3 text-foreground/80">
                      {formatDate(l.date)}{l.time ? <span className="mr-1 text-muted-foreground">{l.time}</span> : null}
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">{l.topic || "—"}</td>
                    <td className="px-4 py-3 text-foreground/80">{l.org || "—"}</td>
                    <td className="px-4 py-3 text-foreground/80">{l.location || "—"}</td>
                    <td className="px-4 py-3 text-center"><StatusBadge item={l} /></td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-primary">{formatMoney(l.fee)}</td>
                    <td className="px-4 py-3 text-center"><Rating value={l.rating} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2 md:hidden">
            {shown.map((l) => (
              <div key={l.id} className="rounded-xl border border-border bg-card p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-foreground">{l.topic || "—"}</div>
                    <div className="truncate text-xs text-muted-foreground">{l.org || "—"}</div>
                  </div>
                  <StatusBadge item={l} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span>{formatDate(l.date)}{l.time ? ` · ${l.time}` : ""}</span>
                  {l.location ? <span>{l.location}</span> : null}
                  <Rating value={l.rating} />
                </div>
                <div className="mt-2 text-sm font-semibold text-primary">{formatMoney(l.fee)}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default LecturerHistoryPanel;