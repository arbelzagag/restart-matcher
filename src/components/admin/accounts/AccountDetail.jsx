// עמוד תיק לקוח — כותרת ארגון, אנשי קשר והיסטוריית הזדמנויות.
// עיצוב מודולרי עם רקע בהיר, כרטיס פרטים, אזור אנשי קשר וטבלת פניות מסוננת.
import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { AccountDossier } from "./AccountDossier";
import { ContactsSection } from "./ContactsSection";
import { OpportunitiesLedger } from "./OpportunitiesLedger";
import { AccountEditDialog } from "./AccountEditDialog";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const BG_IMG =
  "https://media.base44.com/images/public/6b087298172b0231dc9c3b19/bc3cef6a66003ae074e3213624dab8ff_generated_bf4f7a36.jpg";

export function AccountDetail({ accountId }) {
  const navigate = useNavigate();
  const [account, setAccount] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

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
      base44.entities.Lecturer.filter({}, { limit: 500 }).then(rowsOf),
    ]).then(([acc, cons, opps, lecs]) => {
      setAccount(acc);
      setContacts(cons);
      setOpportunities(opps);
      setLecturers(lecs);
      setLoading(false);
    });
  }, [accountId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        <span className="mr-3 text-base text-slate-500">טוען…</span>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-100">
        <p className="text-base text-slate-500">הלקוח לא נמצא</p>
        <button onClick={() => navigate({ to: "/accounts" })} className="btn-secondary">חזרה ללקוחות</button>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-slate-100">
      {/* רקע עליון */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[340px]"
        style={{ backgroundImage: `url(${BG_IMG})`, backgroundSize: "cover", backgroundPosition: "center", opacity: 0.55 }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[340px]"
        style={{ background: "linear-gradient(180deg, rgba(241,245,249,0.2), #F1F5F9)" }}
      />

      <div className="relative mx-auto max-w-[1200px] px-6 py-10 md:px-10">
        {/* שורה עליונה */}
        <div className="rise-anim flex flex-wrap items-start justify-between gap-4" style={{ animationDelay: "0.05s" }}>
          <div>
            <button
              onClick={() => navigate({ to: "/accounts" })}
              className="inline-flex items-center gap-2 text-base font-light text-slate-500 transition-colors hover:text-emerald-600"
            >
              <ArrowRight className="h-5 w-5" /> חזרה ללקוחות
            </button>
            <div className="mt-3">
              <h1 className="text-4xl font-bold leading-tight text-slate-900 md:text-5xl">{account.account_name}</h1>
              <p className="mt-2 text-lg font-light text-slate-500">כרטיס לקוח והיסטוריית פניות</p>
            </div>
          </div>
        </div>

        {/* תוכן */}
        <div className="mt-8 flex flex-col gap-8">
          <div style={{ animationDelay: "0.2s" }}>
            <AccountDossier account={account} opportunityCount={opportunities.length} onEdit={() => setEditOpen(true)} />
          </div>
          <div style={{ animationDelay: "0.35s" }}>
            <ContactsSection contacts={contacts} />
          </div>
          <div style={{ animationDelay: "0.5s" }}>
            <OpportunitiesLedger opportunities={opportunities} contacts={contacts} lecturers={lecturers} />
          </div>
        </div>
      </div>

      <AccountEditDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        account={account}
        onSaved={(updated) => setAccount(updated)}
      />
    </div>
  );
}

export default AccountDetail;