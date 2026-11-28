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
    const now = new Date();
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
    <div className="mx-auto max-w-[900px] px-6 py-8">
      <h1 className="text-[28px] font-bold text-foreground">לוח בקרה — ההרצאות שביצעתי</h1>
      <p className="mt-1.5 mb-8 text-[17px] text-muted-foreground">סיכום ההרצאות והשכר שלך לפי טווח תאריכים</p>

      {/* Range filter */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {RANGES.map((r) => (
          <button
            key={r.key}
            onClick={() => setRange(r.key)}
            className="rounded-full px-4 py-2 text-[15px] font-semibold transition-colors"
            style={{
              background: range === r.key ? "hsl(var(--primary))" : "hsl(var(--card))",
              color: range === r.key ? "hsl(var(--primary-foreground))" : "hsl(var(--muted-foreground))",
              border: range === r.key ? "1px solid hsl(var(--primary))" : "1px solid hsl(var(--border))",
            }}
          >
            {r.label}
          </button>
        ))}
        {range === "custom" && (
          <div className="flex items-center gap-2">
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-[10px] border border-border bg-card px-3 py-2 text-[15px] outline-none focus:border-primary" />
            <span className="text-muted-foreground">עד</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-[10px] border border-border bg-card px-3 py-2 text-[15px] outline-none focus:border-primary" />
          </div>
        )}
      </div>

      {/* Summary */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <SummaryCard icon={CalendarDays} label="הרצאות שבוצעו" value={String(filtered.length)} fg="185 100% 24%" bg="185 59% 92%" />
        <SummaryCard icon={Wallet} label="סה״כ שכר" value={"₪" + total.toLocaleString()} fg="212 69% 39%" bg="213 69% 94%" />
        <SummaryCard icon={Wallet} label="ממתין לתשלום" value={"₪" + pending.toLocaleString()} fg="36 100% 27%" bg="41 91% 91%" />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full text-[15px]">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-[13px] text-muted-foreground">
              <th className="px-4 py-3.5 text-start font-semibold">תאריך</th>
              <th className="px-4 py-3.5 text-start font-semibold">נושא</th>
              <th className="px-4 py-3.5 text-start font-semibold">ארגון</th>
              <th className="px-4 py-3.5 text-start font-semibold">מיקום</th>
              <th className="px-4 py-3.5 text-center font-semibold">משתתפים</th>
              <th className="px-4 py-3.5 text-start font-semibold">השכר שלי</th>
              <th className="px-4 py-3.5 text-center font-semibold">דירוג</th>
              <th className="px-4 py-3.5 text-center font-semibold">תשלום</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">אין הרצאות בטווח זה</td></tr>
            ) : filtered.map((l) => (
              <tr key={l.id} className="border-b border-border transition-colors hover:bg-accent/40">
                <td className="px-4 py-3.5 whitespace-nowrap text-foreground">{formatDate(l.date)}</td>
                <td className="px-4 py-3.5 font-semibold text-foreground">{l.topic}</td>
                <td className="px-4 py-3.5 text-foreground">{l.org}</td>
                <td className="px-4 py-3.5 text-foreground">{l.location}</td>
                <td className="px-4 py-3.5 text-center text-foreground">{l.participants}</td>
                <td className="px-4 py-3.5 font-bold text-primary">₪{l.fee.toLocaleString()}</td>
                <td className="px-4 py-3.5 text-center">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="font-semibold text-foreground">{l.rating}</span>
                  </span>
                </td>
                <td className="px-4 py-3.5 text-center">
                  <span
                    className="inline-flex items-center rounded-full px-2.5 py-1 text-[13px] font-semibold whitespace-nowrap"
                    style={
                      l.paymentStatus === "שולם"
                        ? { color: "hsl(168 81% 23%)", background: "hsl(163 43% 92%)" }
                        : { color: "hsl(36 100% 27%)", background: "hsl(41 91% 91%)" }
                    }
                  >
                    {l.paymentStatus}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-[14px] text-muted-foreground">מחיר הלקוח אינו מוצג לך — רק השכר האישי שלך. התשלום מתקבל בחודש שאחרי ביצוע ההרצאות.</p>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, fg, bg }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-[10px]" style={{ background: `hsl(${bg})`, color: `hsl(${fg})` }}>
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <div className="text-2xl font-bold text-foreground">{value}</div>
          <div className="text-[14px] text-muted-foreground">{label}</div>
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