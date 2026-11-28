import { Star } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/lecturer-format";

function PaymentBadge({ status }) {
  const paid = status === "שולם";
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
        paid ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-amber-50 text-amber-700 ring-amber-200"
      }`}
    >
      {status}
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

export function PerformedLecturesTable({ lectures }) {
  if (lectures.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
        אין הרצאות בטווח התאריכים שנבחר
      </div>
    );
  }

  return (
    <>
      {/* טבלה — מסכים רחבים */}
      <div className="hidden overflow-x-auto rounded-xl border border-border bg-card shadow-sm md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
              <th className="px-4 py-3 text-start font-medium">תאריך</th>
              <th className="px-4 py-3 text-start font-medium">נושא</th>
              <th className="px-4 py-3 text-start font-medium">ארגון</th>
              <th className="px-4 py-3 text-center font-medium">משתתפים</th>
              <th className="px-4 py-3 text-start font-medium">השכר שלי</th>
              <th className="px-4 py-3 text-center font-medium">דירוג</th>
              <th className="px-4 py-3 text-center font-medium">תשלום</th>
            </tr>
          </thead>
          <tbody>
            {lectures.map((l) => (
              <tr key={l.id} className="border-b border-border/60 transition-colors last:border-0 hover:bg-accent/40">
                <td className="whitespace-nowrap px-4 py-3 text-foreground/80">{formatDate(l.date)}</td>
                <td className="px-4 py-3 font-medium text-foreground">{l.topic}</td>
                <td className="px-4 py-3 text-foreground/80">{l.org}</td>
                <td className="px-4 py-3 text-center text-foreground/80">{l.participants}</td>
                <td className="whitespace-nowrap px-4 py-3 font-semibold text-primary">{formatMoney(l.fee)}</td>
                <td className="px-4 py-3 text-center">
                  <Rating value={l.rating} />
                </td>
                <td className="px-4 py-3 text-center">
                  <PaymentBadge status={l.paymentStatus} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* כרטיסים — מובייל */}
      <div className="space-y-2 md:hidden">
        {lectures.map((l) => (
          <div key={l.id} className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate font-medium text-foreground">{l.topic}</div>
                <div className="truncate text-xs text-muted-foreground">{l.org}</div>
              </div>
              <PaymentBadge status={l.paymentStatus} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>{formatDate(l.date)}</span>
              <span>{l.participants} משתתפים</span>
              <Rating value={l.rating} />
            </div>
            <div className="mt-2 text-sm font-semibold text-primary">{formatMoney(l.fee)}</div>
          </div>
        ))}
      </div>
    </>
  );
}

export default PerformedLecturesTable;