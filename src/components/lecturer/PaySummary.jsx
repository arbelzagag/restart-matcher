import { CheckCircle2, Clock } from "lucide-react";
import { formatMoney } from "@/lib/lecturer-format";

// סיכום שכר: סכום כולל, ששולם וממתין — כמדדים קשורים עם פס התקדמות יחסי.
export function PaySummary({ lectures }) {
  const total = lectures.reduce((s, l) => s + (l.fee || 0), 0);
  const paid = lectures.filter((l) => l.paymentStatus === "שולם").reduce((s, l) => s + (l.fee || 0), 0);
  const pending = total - paid;
  const paidPct = total > 0 ? Math.round((paid / total) * 100) : 0;
  const pendingPct = total > 0 ? 100 - paidPct : 0;

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-muted-foreground">סה״כ שכר בתקופה</div>
          <div className="mt-2 text-3xl font-bold tracking-tight text-foreground">{formatMoney(total)}</div>
          <div className="mt-2 text-xs text-muted-foreground">{lectures.length} הרצאות שבוצעו</div>
        </div>
      </div>

      <div className="mt-6 h-2.5 w-full overflow-hidden rounded-full bg-muted">
        <div className="flex h-full w-full">
          <div
            className="h-full bg-emerald-500 transition-all duration-500 ease-out"
            style={{ width: `${paidPct}%` }}
          />
          <div
            className="h-full bg-amber-400 transition-all duration-500 ease-out"
            style={{ width: `${pendingPct}%` }}
          />
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Metric icon={CheckCircle2} tone="green" label="שולם" value={formatMoney(paid)} percent={paidPct} />
        <Metric icon={Clock} tone="amber" label="ממתין לתשלום" value={formatMoney(pending)} percent={pendingPct} />
      </div>
    </div>
  );
}

function Metric({ icon: Icon, label, value, percent, tone }) {
  const toneCls = {
    green: "text-emerald-700 bg-emerald-50",
    amber: "text-amber-700 bg-amber-50",
  }[tone];

  return (
    <div className="flex items-center gap-3 rounded-xl bg-muted/40 p-4">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${toneCls}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="mt-1 truncate text-base font-semibold text-foreground">{value}</div>
      </div>
      <span className="shrink-0 text-sm font-medium text-muted-foreground">{percent}%</span>
    </div>
  );
}

export default PaySummary;