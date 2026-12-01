import { useState, useEffect, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { Building2, Users, Inbox, Loader2, Search, GitMerge } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { PageShell } from "@/components/PageShell";
import { MergeAccountsDialog } from "./MergeAccountsDialog";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

export function AccountsList() {
  const [accounts, setAccounts] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [links, setLinks] = useState([]);
  const [oppCounts, setOppCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [mergeOpen, setMergeOpen] = useState(false);

  useEffect(() => {
    Promise.all([
      base44.entities.Account.filter({}, { limit: 500, sort: "account_name" }),
      base44.entities.Contact.filter({}, { limit: 500 }),
      base44.entities.ContactAccount.filter({}, { limit: 1000 }),
      base44.entities.Opportunity.aggregate({ groupBy: "account_id" }),
    ]).then(([accs, cons, lnks, agg]) => {
      setAccounts(rowsOf(accs));
      setContacts(rowsOf(cons));
      setLinks(rowsOf(lnks));
      const counts = {};
      (agg.rows || []).forEach((r) => { if (r.account_id) counts[r.account_id] = r.count; });
      setOppCounts(counts);
      setLoading(false);
    });
  }, []);

  const contactNames = useMemo(() => {
    const m = {};
    contacts.forEach((c) => (m[c.id] = c));
    return m;
  }, [contacts]);

  const contactsByAccount = useMemo(() => {
    const m = {};
    links.forEach((l) => {
      if (!m[l.account_id]) m[l.account_id] = [];
      const c = contactNames[l.contact_id];
      if (c) m[l.account_id].push(c);
    });
    return m;
  }, [links, contactNames]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter((a) => (a.account_name || "").toLowerCase().includes(q));
  }, [accounts, search]);

  return (
    <PageShell
      title="לקוחות"
      subtitle="כרטיסי לקוח והיסטוריית פניות"
      actions={
        <button onClick={() => setMergeOpen(true)} className="btn-secondary">
          <GitMerge className="h-4 w-4" /> איחוד כרטיסים
        </button>
      }
    >
      <div className="relative mb-4 max-w-md">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="חיפוש לקוח…"
          className="h-10 w-full rounded-lg border border-border bg-card pr-10 pl-4 text-[15px] focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="mr-2 text-[15px] text-muted-foreground">טוען…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center text-[15px] text-muted-foreground">אין לקוחות</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((a) => {
            const accContacts = contactsByAccount[a.id] || [];
            const oppCount = oppCounts[a.id] || 0;
            return (
              <Link
                key={a.id}
                to="/accounts/$accountId"
                params={{ accountId: a.id }}
                className="group rounded-2xl border border-border bg-card p-4 transition-all hover:border-primary hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[16px] font-bold text-foreground group-hover:text-primary">{a.account_name}</h3>
                    {a.phone && <div className="text-[13px] text-muted-foreground" dir="ltr">{a.phone}</div>}
                  </div>
                </div>
                <div className="mt-3 flex gap-4 text-[13px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Inbox className="h-3.5 w-3.5" /> {oppCount} פניות
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> {accContacts.length} אנשי קשר
                  </span>
                </div>
                {accContacts.length > 0 && (
                  <div className="mt-2 truncate text-[13px] text-muted-foreground">
                    {accContacts.map((c) => c.full_name).join(" · ")}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}

      <MergeAccountsDialog open={mergeOpen} onClose={() => setMergeOpen(false)} />
    </PageShell>
  );
}

export default AccountsList;