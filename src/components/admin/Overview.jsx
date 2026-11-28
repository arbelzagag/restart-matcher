import { useMemo } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { ClipboardList, Clock, CalendarDays, Wallet, TrendingUp } from "lucide-react";
import { OPPORTUNITY_STATUSES, opportunities, openOpportunities, lecturerById } from "@/lib/sample-data";

const STATUS_COLORS = {
  "חדשה": "#3b82f6",
  "פרטים אושרו": "#f59e0b",
  "ממתין לתשובות": "#a855f7",
  "מרצה נבחר": "#00acc1",
  "אושרה": "#10b981",
  "בוצעה": "#9ca3af",
};

export function Overview() {
  const byStatus = useMemo(() => {
    const m = {};
    OPPORTUNITY_STATUSES.forEach((s) => (m[s] = 0));
    opportunities.forEach((o) => (m[o.status] = (m[o.status] || 0) + 1));
    return OPPORTUNITY_STATUSES.map((s) => ({ name: s, value: m[s], color: STATUS_COLORS[s] }));
  }, []);

  const byMonth = useMemo(() => {
    const m = {};
    opportunities.forEach((o) => {
      const mon = o.date.slice(0, 7);
      m[mon] = (m[mon] || 0) + 1;
    });
    return Object.keys(m).sort().map((k) => ({ month: k.slice(5) + "/" + k.slice(2, 4), count: m[k] }));
  }, []);

  const waitingAnswers = openOpportunities.filter((o) => o.status === "ממתין לתשובות" && o.answers.pending > 0).length;
  const upcoming = opportunities.filter((o) => o.status === "אושרה" || o.status === "מרצה נבחר").slice(0, 5);
  const pendingPayment = opportunities
    .filter((o) => o.status === "בוצעה" && o.paymentStatus === "ממתין")
    .reduce((s, o) => s + (o.fee || 0), 0);

  const stats = [
    { icon: ClipboardList, label: "הזמנות פתוחות", value: openOpportunities.length, tone: "primary" },
    { icon: Clock, label: "ממתינות לתשובות", value: waitingAnswers, tone: "purple" },
    { icon: CalendarDays, label: "הרצאות קרובות", value: upcoming.length, tone: "blue" },
    { icon: Wallet, label: "ממתין לתשלום למרצים", value: "₪" + pendingPayment.toLocaleString(), tone: "amber" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <h1 className="mb-6 text-2xl font-semibold text-foreground">מבט על</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => <StatCard key={s.label} stat={s} />)}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="הזמנות לפי סטטוס">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={byStatus} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} interval={0} angle={-12} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
              <Tooltip cursor={{ fill: "hsl(var(--accent))" }} contentStyle={{ borderRadius: 8, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {byStatus.map((e) => <Cell key={e.name} fill={e.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="הזמנות לאורך זמן">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={byMonth} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Line type="monotone" dataKey="count" stroke="#00acc1" strokeWidth={2.5} dot={{ r: 4, fill: "#00acc1" }} />
            </LineChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title="הרצאות קרובות">
          {upcoming.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">אין הרצאות קרובות</p>
          ) : (
            <div className="divide-y divide-border">
              {upcoming.map((o) => {
                const lec = o.lecturer ? lecturerById(o.lecturer) : null;
                return (
                  <div key={o.id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-medium text-foreground">{o.topic}</div>
                      <div className="text-xs text-muted-foreground">{o.org} · {formatDate(o.date)} {o.time}</div>
                    </div>
                    <div className="text-start">
                      <div className="text-sm font-medium text-foreground">{lec?.name || "—"}</div>
                      <div className="text-xs text-muted-foreground">{o.participants} משתתפים</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

function StatCard({ stat }) {
  const { icon: Icon, label, value, tone } = stat;
  const toneCls = {
    primary: "text-primary bg-primary/10",
    purple: "text-purple-600 bg-purple-50",
    blue: "text-blue-600 bg-blue-50",
    amber: "text-amber-600 bg-amber-50",
  }[tone];
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${toneCls}`}><Icon className="h-5 w-5" /></span>
        <TrendingUp className="h-4 w-4 text-muted-foreground/40" />
      </div>
      <div className="mt-3 text-2xl font-bold text-foreground">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <h2 className="mb-4 text-sm font-semibold text-foreground">{title}</h2>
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