import { useMemo, useState } from "react";
import { Star, Wallet, CalendarDays } from "lucide-react";
import { myPerformedLectures } from "@/lib/sample-data";

const RANGES = [
  { key: "month", label: "חודש" },
  { key: "quarter", label: "רבעון" },
  { key: "year", label: "שנה" },
  { key: "custom", label: "טווח מותאם" },
];

export function MyLectures() {
  const [range, setRange] = useState("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const filtered = useMemo(() => {
    const now = new Date("2026-11-28");
    const start = new Date(now);
    if (range === "month") start.setMonth(start.getMonth() - 1);
    else if (range === "quarter") start.setMonth(start.getMonth() - 3);
    else if (range === "year") start.setFullYear(start.getFullYear() - 1);
    else if (range === "custom") {
      const f = from ? new Date(from) : null;
      const t = to ? new Date(to) : new Date(now);
      if (f) return myPerformedLectures.filter((l) => new Date(l.date) >= f && new Date(l.date) <= t);
    }
    return myPerformedLectures.filter((l) => new Date(l.date) >= start && new Date(l.date) <= now);
  }, [range, from, to]);

  const total = filtered.reduce((s, l) => s + l.fee, 0);
  const paid = filtered.filter((l) => l.paymentStatus === "שולם").reduce((s, l) => s + l.fee, 0);
  const pending = total - paid;

  return (
    <div className="mx-auto max-w-5xl px-6 py-6">
      <h1 className="mb-1 text-2xl font-semibold text-foreground">לוח בקרה — ההרצאות שביצעתי</h1>
      <p className="mb-6 text-sm text-muted-foreground">סיכום ההרצאות והשכר שלך לפי טווח תאריכים</p>

      {/* Range filter */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {RANGES.map((r) => (
          <button
            key={r.key}
            onClick={() => setRange(r.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ring-1 transition-colors ${
              range === r.key ? "bg-primary text-primary-foreground ring-primary" : "bg-card text-foreground/75 ring-border hover:bg-accent"
            }`}
          >
            {r.label}
          </button>
        ))}
        {range === "custom" && (
          <div className="flex items-center gap-2">
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border border-input bg-card px-3 py-1.5 text-sm outline-none focus:border-primary" />
            <span className="text-muted-foreground">עד</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-lg border border-input bg-card px-3 py-1.5 text-sm outline-none focus:border-primary" />
          </div>
        )}
      </div>

      {/* Summary */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <SummaryCard icon={CalendarDays} label="הרצאות שבוצעו" value={String(filtered.length)} tone="primary" />
        <SummaryCard icon={Wallet} label="סה״כ שכר" value={"₪" + total.toLocaleString()} tone="blue" />
        <SummaryCard icon={Wallet} label="ממתין לתשלום" value={"₪" + pending.toLocaleString()} tone="amber" />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
              <th className="px-4 py-3 text-start font-medium">תאריך</th>
              <th className="px-4 py-3 text-start font-medium">נושא</th>
              <th className="px-4 py-3 text-start font-medium">ארגון</th>
              <th className="px-4 py-3 text-start font-medium">מיקום</th>
              <th className="px-4 py-3 text-center font-medium">משתתפים</th>
              <th className="px-4 py-3 text-start font-medium">השכר שלי</th>
              <th className="px-4 py-3 text-center font-medium">דירוג</th>
              <th className="px-4 py-3 text-center font-medium">תשלום</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">אין הרצאות בטווח זה</td></tr>
            ) : filtered.map((l) => (
              <tr key={l.id} className="border-b border-border/60 transition-colors hover:bg-accent/40">
                <td className="px-4 py-3 whitespace-nowrap text-foreground/80">{formatDate(l.date)}</td>
                <td className="px-4 py-3 font-medium text-foreground">{l.topic}</td>
                <td className="px-4 py-3 text-foreground/80">{l.org}</td>
                <td className="px-4 py-3 text-foreground/80">{l.location}</td>
                <td className="px-4 py-3 text-center text-foreground/80">{l.participants}</td>
                <td className="px-4 py-3 font-semibold text-primary">₪{l.fee.toLocaleString()}</td>
                <td className="px-4 py-3 text-center">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span className="text-foreground">{l.rating}</span>
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${l.paymentStatus === "שולם" ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-amber-50 text-amber-700 ring-amber-200"}`}>
                    {l.paymentStatus}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">מחיר הלקוח אינו מוצג לך — רק השכר האישי שלך. התשלום מתקבל בחודש שאחרי ביצוע ההרצאות.</p>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, tone }) {
  const toneCls = {
    primary: "text-primary bg-primary/10",
    blue: "text-blue-600 bg-blue-50",
    amber: "text-amber-600 bg-amber-50",
  }[tone];
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${toneCls}`}><Icon className="h-5 w-5" /></span>
        <div>
          <div className="text-2xl font-bold text-foreground">{value}</div>
          <div className="text-xs text-muted-foreground">{label}</div>
        </div>
      </div>
    </div>
  );
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default MyLectures;