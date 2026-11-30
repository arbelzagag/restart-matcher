import { useMemo } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Cell } from "recharts";
import { PageShell } from "@/components/PageShell";
import { ClipboardList, Clock, CalendarDays, Wallet } from "lucide-react";
import { STAGES } from "@/lib/stages";
import { lecturerById } from "@/lib/live-data";
import { useOpportunityStore } from "@/lib/opportunityStore";

export function Overview() {
  const { opportunities: all } = useOpportunityStore();
  // בספירות ובגרפים: רק מה שבלוח (פתוחות + אחרי ההרצאה). סגורות ולא מוכרות — לא נספרות.
  const opportunities = all.filter((o) => o.boardState === "open" || o.boardState === "done");
  const openOpportunities = opportunities.filter((o) => o.boardState === "open");
  const byStatus = useMemo(() => {
    const m = {};
    STAGES.forEach((s) => (m[s.num] = 0));
    opportunities.forEach((o) => {
      const stage = STAGES.find((s) => s.status === o.status);
      if (stage) m[stage.num] += 1;
    });
    return STAGES.map((s) => ({ name: s.label, value: m[s.num], color: `hsl(${s.fg})` }));
  }, [opportunities]);

  const byMonth = useMemo(() => {
    const m = {};
    opportunities.forEach((o) => {
      if (!o.date) return;
      const mon = o.date.slice(0, 7);
      m[mon] = (m[mon] || 0) + 1;
    });
    return Object.keys(m).sort().map((k) => ({ month: k.slice(5) + "/" + k.slice(2, 4), count: m[k] }));
  }, [opportunities]);

  const waitingAnswers = openOpportunities.filter((o) => o.status === "ממתין לתשובות" && o.answers.pending > 0).length;
  const upcoming = opportunities.filter((o) => o.status === "אושרה" || o.status === "מרצה נבחר").slice(0, 6);
  const pendingPayment = opportunities
    .filter((o) => o.status === "בוצעה" && o.paymentStatus === "ממתין")
    .reduce((s, o) => s + (o.fee || 0), 0);

  const stats = [
    { icon: ClipboardList, label: "הזמנות פתוחות", value: openOpportunities.length, fg: "185 100% 24%", bg: "185 59% 92%" },
    { icon: Clock, label: "ממתינות לתשובות", value: waitingAnswers, fg: "327 54% 41%", bg: "330 71% 95%" },
    { icon: CalendarDays, label: "הרצאות קרובות", value: upcoming.length, fg: "116 44% 29%", bg: "105 38% 92%" },
    { icon: Wallet, label: "ממתין לתשלום", value: "₪" + pendingPayment.toLocaleString(), fg: "36 100% 27%", bg: "41 91% 91%" },
  ];

  return (
    <PageShell title="מבט על">

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => <StatCard key={s.label} stat={s} />)}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Panel title="הזמנות לפי שלב">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={byStatus} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 13, fontFamily: "Assistant", fill: "hsl(var(--muted-foreground))" }} interval={0} angle={-15} textAnchor="end" height={55} />
              <YAxis tick={{ fontSize: 13, fontFamily: "Assistant", fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
              <Tooltip cursor={{ fill: "hsl(var(--accent))" }} contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", fontSize: 14, fontFamily: "Assistant" }} />
              <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                {byStatus.map((e) => <Cell key={e.name} fill={e.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="הזמנות לאורך זמן">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={byMonth} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 13, fontFamily: "Assistant", fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tick={{ fontSize: 13, fontFamily: "Assistant", fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", fontSize: 14, fontFamily: "Assistant" }} />
              <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 4, fill: "hsl(var(--primary))" }} />
            </LineChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <div className="mt-8">
        <Panel title="הרצאות קרובות">
          {upcoming.length === 0 ? (
            <p className="py-8 text-center text-[15px] text-muted-foreground">אין הרצאות קרובות</p>
          ) : (
            <div className="divide-y divide-border">
              {upcoming.map((o) => {
                const lec = o.lecturer ? lecturerById(o.lecturer) : null;
                return (
                  <div key={o.id} className="flex items-center justify-between py-3.5">
                    <div>
                      <div className="text-[16px] font-semibold text-foreground">{o.topic}</div>
                      <div className="text-[14px] text-muted-foreground">{o.org} · {formatDate(o.date)} {o.time}</div>
                    </div>
                    <div className="text-left">
                      <div className="text-[15px] font-semibold text-foreground">{lec?.name || "—"}</div>
                      <div className="text-[14px] text-muted-foreground">{o.participants} משתתפים</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </div>
    </PageShell>
  );
}

function StatCard({ stat }) {
  const { icon: Icon, label, value, fg, bg } = stat;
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

function Panel({ title, children }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <h2 className="mb-4 text-[20px] font-bold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}`;
}

export default Overview;