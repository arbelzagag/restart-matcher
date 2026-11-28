import { Phone, Send, AlertCircle, ArrowLeft } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { OpportunitiesTable } from "@/components/admin/OpportunitiesTable";
import { openOpportunities } from "@/lib/sample-data";

export function AdminHome() {
  const navigate = useNavigate();
  const rows = openOpportunities;

  const newLeads = rows.filter((o) => o.status === "חדשה");
  const readyToSend = rows.filter((o) => o.status === "פרטים אושרו");
  const noAnswers = rows.filter((o) => o.status === "ממתין לתשובות" && o.answers.pending > 0 && o.answers.approved === 0);

  const actions = [
    { key: "new", icon: Phone, title: "הזמנות חדשות לטלפון", count: newLeads.length, sub: "ממתינות לשיחת אימות פרטים ומחיר", tone: "blue" },
    { key: "send", icon: Send, title: "ממתינות לשיגור זימונים", count: readyToSend.length, sub: "מוכנות לשליחת זימוני זמינות למרצים", tone: "primary" },
    { key: "noans", icon: AlertCircle, title: "אין תשובות ממרצים", count: noAnswers.length, sub: "פניות שדורשות מעקב ותזכורות", tone: "amber" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">בוקר טוב, ניר</h1>
        <p className="mt-1 text-sm text-muted-foreground">{formatToday()}</p>
      </div>

      {/* Action cards */}
      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-foreground">פניות שדורשות פעולה</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {actions.map((a) => (
            <ActionCard key={a.key} action={a} />
          ))}
        </div>
      </section>

      {/* Open orders table */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">כל ההזמנות הפתוחות</h2>
          <span className="text-xs text-muted-foreground">{rows.length} הזמנות פתוחות</span>
        </div>
        <OpportunitiesTable
          rows={rows}
          onRowClick={(o) => navigate({ to: "/opportunities/$id", params: { id: o.id } })}
        />
      </section>
    </div>
  );
}

function ActionCard({ action }) {
  const { icon: Icon, title, count, sub, tone } = action;
  const toneCls = {
    blue: "text-blue-600 bg-blue-50 ring-blue-100",
    primary: "text-primary bg-primary/10 ring-primary/20",
    amber: "text-amber-600 bg-amber-50 ring-amber-100",
  }[tone];
  return (
    <div className="group rounded-xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between">
        <div className={`flex h-11 w-11 items-center justify-center rounded-lg ring-1 ring-inset ${toneCls}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="text-3xl font-bold text-foreground">{count}</div>
      </div>
      <h3 className="mt-4 text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
      <button className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary/80">
        טפל עכשיו
        <ArrowLeft className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function formatToday() {
  try {
    return new Date().toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  } catch {
    return new Date().toLocaleDateString();
  }
}

export default AdminHome;