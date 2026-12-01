import { useState, useEffect } from "react";
import { useNavigate, Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Users, Inbox, Phone, Mail, Loader2, GitMerge, ChevronLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { PageShell } from "@/components/PageShell";
import { StatusBadge } from "@/components/StatusBadge";
import { MergeAccountsDialog } from "./MergeAccountsDialog";
import { stageByStatus } from "@/lib/stages";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

export function AccountDetail({ accountId }) {
  const navigate = useNavigate();
  const [account, setAccount] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mergeOpen, setMergeOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      base44.entities.Account.get(accountId).catch(() => null),
      base44.entities.ContactAccount.filter({ account_id: accountId }, { limit: 100 }).then((r) => {
        const links = rowsOf(r);
        if (!links.length) return [];
        return base44.entities.Contact.filter({ id: { $in: links.map((l) => l.contact_id) } }, { limit: 100 }).then(rowsOf);
      }),
      base44.entities.Opportunity.filter({ account_id: accountId }, { limit: 200, sort: "-created_date" }).then(rowsOf),
    ]).then(([acc, cons, opps]) => {
      setAccount(acc);
      setContacts(cons);
      setOpportunities(opps);
      setLoading(false);
    });
  }, [accountId]);

  if (loading) {
    return (
      <PageShell>
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="mr-2 text-[15px] text-muted-foreground">טוען…</span>
        </div>
      </PageShell>
    );
  }

  if (!account) {
    return (
      <PageShell>
        <div className="py-16 text-center">
          <p className="text-[16px] text-muted-foreground">הלקוח לא נמצא</p>
          <button onClick={() => navigate({ to: "/accounts" })} className="btn-secondary mt-4">חזרה ללקוחות</button>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title={account.account_name}
      subtitle="כרטיס לקוח והיסטוריית פניות"
      actions={
        <button onClick={() => setMergeOpen(true)} className="btn-secondary">
          <GitMerge className="h-4 w-4" /> איחוד עם לקוח אחר
        </button>
      }
    >
      <button
        onClick={() => navigate({ to: "/accounts" })}
        className="mb-4 inline-flex items-center gap-1.5 text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowRight className="h-4 w-4" /> חזרה ללקוחות
      </button>

      {/* פרטי הלקוח */}
      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
            <Building2 className="h-7 w-7" />
          </span>
          <div className="flex-1">
            <h2 className="text-[22px] font-bold text-foreground">{account.account_name}</h2>
            <div className="mt-2 flex flex-wrap gap-4 text-[14px] text-muted-foreground">
              {account.phone && <span className="inline-flex items-center gap-1.5" dir="ltr"><Phone className="h-3.5 w-3.5" /> {account.phone}</span>}
              {account.email && <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> {account.email}</span>}
              {account.address && <span>{account.address}</span>}
            </div>
          </div>
        </div>
      </section>

      {/* אנשי קשר */}
      <section className="mt-6 rounded-2xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          <h3 className="text-[18px] font-bold text-foreground">אנשי קשר ({contacts.length})</h3>
        </div>
        {contacts.length === 0 ? (
          <p className="text-[14px] text-muted-foreground">אין אנשי קשר משויכים</p>
        ) : (
          <div className="space-y-2">
            {contacts.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <div className="text-[15px] font-semibold text-foreground">{c.full_name}</div>
                  <div className="flex gap-4 text-[13px] text-muted-foreground">
                    {c.phone && <span dir="ltr">{c.phone}</span>}
                    {c.email && <span>{c.email}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* היסטוריית פניות */}
      <section className="mt-6 rounded-2xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Inbox className="h-5 w-5 text-primary" />
          <h3 className="text-[18px] font-bold text-foreground">היסטוריית פניות ({opportunities.length})</h3>
        </div>
        {opportunities.length === 0 ? (
          <p className="text-[14px] text-muted-foreground">אין פניות עדיין</p>
        ) : (
          <div className="divide-y divide-border">
            {opportunities.map((o) => {
              const stage = stageByStatus(boardStageOf(o));
              const date = o.confirmed_datetime ? String(o.confirmed_datetime).slice(0, 10) : o.requested_date || "";
              return (
                <Link
                  key={o.id}
                  to="/opportunities/$id"
                  params={{ id: o.id }}
                  className="flex items-center justify-between py-3.5 transition-colors hover:bg-muted/50 -mx-3 px-3 rounded-lg"
                >
                  <div>
                    <div className="text-[16px] font-semibold text-foreground">{o.opportunity_title}</div>
                    <div className="text-[14px] text-muted-foreground">
                      {date && formatDate(date)}
                      {o.requested_location && ` · ${o.requested_location}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[14px] text-muted-foreground">{stage.label}</span>
                    <ChevronLeft className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <MergeAccountsDialog open={mergeOpen} onClose={() => setMergeOpen(false)} preselectedId={accountId} />
    </PageShell>
  );
}

// מיפוי סטטוסים לשלב תצוגה (מקוצר מ-views.server.js לתצוגת היסטוריה)
function boardStageOf(o) {
  if (o.sales_status !== "approved") {
    if (["did_not_happen", "future_opportunity"].includes(o.sales_status)) return "בוצעה";
    return o.sales_status === "new" ? "חדשה" : "פרטים אושרו";
  }
  const m = {
    not_started: "ממתין לתשובות",
    awaiting_assignment: "ממתין לתשובות",
    coordinating: "ממתין לתשובות",
    availability_received: "מרצה נבחר",
    assigned: "אושרה",
    completed: "בוצעה",
    cancelled: "בוצעה",
    not_held: "בוצעה",
  };
  return m[o.operational_status] || "חדשה";
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default AccountDetail;