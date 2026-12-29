// כרטיס לקוח בעמוד אחד, כמו עמוד הפנייה: ראש עם פעולות ונתונים, אנשי קשר ופרטים בצד, ופניות ופעילות במרכז.
import { useState, useEffect, useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import { base44 } from "@/api/base44Client";
import { BackButton } from "@/components/PageHeader";
import { PageShell } from "@/components/PageShell";
import { CardSkeleton, RowsSkeleton } from "@/components/Rows";
import { AccountDossier } from "./AccountDossier";
import { OpportunitiesLedger } from "./OpportunitiesLedger";
import { AccountEditDialog } from "./AccountEditDialog";
import AccountActivity from "./AccountActivity";
import AccountContacts from "./AccountContacts";
import AccountFacts from "./AccountFacts";
import AccountNote from "./AccountNote";
import { accountSummary } from "@/lib/account-summary";
import { adminListContacts } from "@/lib/contacts-fns";
import { saveClientContact } from "@/lib/save-client-contact";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

const LAYOUT = "grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]";

// from — העמוד שממנו נכנסו (פנייה, לוח): כפתור החזרה מחזיר לשם, במקום ״חזרה ללקוחות״.
const backLabel = (from) => (from.startsWith("/inquiries") || from.startsWith("/opportunities") ? "חזרה לפנייה" : from === "/" || from.startsWith("/dashboard") ? "חזרה ללוח" : "חזרה");

export function AccountDetail({ accountId, from }) {
  const back = { from, to: "/accounts", label: from ? backLabel(from) : "חזרה ללקוחות" };
  const listContacts = useServerFn(adminListContacts);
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
      listContacts({ data: { accountId } }).then((r) => r.contacts || []).catch(() => []),
      base44.entities.Opportunity.filter({ account_id: accountId }, { limit: 200, sort: "-created_date" }).then(rowsOf),
      base44.entities.Lecturer.filter({}, { limit: 500 }).then(rowsOf),
    ]).then(([acc, cons, opps, lecs]) => {
      setAccount(acc);
      setContacts(cons);
      setOpportunities(opps);
      setLecturers(lecs);
      setLoading(false);
    });
  }, [accountId]); // eslint-disable-line react-hooks/exhaustive-deps
  const summary = useMemo(() => accountSummary(opportunities), [opportunities]);

  if (loading) {
    return (
      <PageShell width="wide">
        <CardSkeleton lines={2} className="mb-4" />
        <div className={LAYOUT}>
          <div className="space-y-4"><CardSkeleton lines={3} /><CardSkeleton lines={2} /></div>
          <RowsSkeleton rows={5} />
        </div>
      </PageShell>
    );
  }

  if (!account) {
    return (
      <PageShell back={<BackButton {...back} />} title="הלקוח לא נמצא">
        <p className="text-[15px] text-muted-foreground">ייתכן שהלקוח אוחד עם לקוח אחר או שהקישור ישן</p>
      </PageShell>
    );
  }

  const main = contacts.find((c) => c.primary);
  const saveContact = async (contact, patch) => {
    const res = await saveClientContact({ account, contact, patch, primary: contact.primary });
    if (res.contact) setContacts((list) => list.map((c) => (c.id === contact.id ? { ...c, phone: res.contact.phone || "", email: res.contact.email || "" } : c)));
    if (res.account) setAccount(res.account);
    return res;
  };

  return (
    <PageShell width="wide">
      <AccountDossier account={account} contact={main} summary={summary} back={back} />
      <div className={`mt-4 ${LAYOUT}`}>
        <aside className="min-w-0 space-y-4 max-lg:order-2">
          <AccountContacts accountId={account.id} contacts={contacts} onContacts={setContacts} onSaveContact={saveContact} />
          <AccountNote account={account} onSaved={setAccount} />
          <AccountFacts account={account} contact={main} onEdit={() => setEditOpen(true)} />
        </aside>
        <div className="min-w-0 space-y-4">
          <OpportunitiesLedger opportunities={opportunities} lecturers={lecturers} />
          <AccountActivity accountId={account.id} />
        </div>
      </div>

      <AccountEditDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        account={account}
        onSaved={(updated) => setAccount(updated)}
      />
    </PageShell>
  );
}

export default AccountDetail;