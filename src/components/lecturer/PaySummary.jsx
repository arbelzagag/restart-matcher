import { CalendarDays, Wallet, CheckCircle2, Clock } from "lucide-react";
import { formatMoney } from "@/lib/lecturer-format";

export function PaySummary({ lectures }) {
  const total = lectures.reduce((s, l) => s + (l.fee || 0), 0);
  const paid = lectures.filter((l) => l.paymentStatus === "שולם").reduce((s, l) => s + (l.fee || 0), 0);
  const pending = total - paid;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Tile icon={CalendarDays} label="הרצאות שבוצעו" value={String(lectures.length)} tone="primary" />
      <Tile icon={Wallet} label="סה״כ שכר" value={formatMoney(total)} tone="blue" />
      <Tile icon={CheckCircle2} label="שולם" value={formatMoney(paid)} tone="green" />
      <Tile icon={Clock} label="ממתין לתשלום" value={formatMoney(pending)} tone="amber" />
    </div>
  );
}

function Tile({ icon: Icon, label, value, tone }) {
  const toneCls = {
    primary: "text-primary bg-primary/10",
    blue: "text-blue-600 bg-blue-50",
    green: "text-emerald-600 bg-emerald-50",
    amber: "text-amber-600 bg-amber-50",
  }[tone];

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${toneCls}`}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <div className="truncate text-xl font-bold text-foreground">{value}</div>
          <div className="text-xs text-muted-foreground">{label}</div>
        </div>
      </div>
    </div>
  );
}

export default PaySummary;