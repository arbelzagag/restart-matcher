// תיק לקוח — כרטיס הלקוח ומתחתיו הפניות שלו.
import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { BackButton } from "@/components/PageHeader";
import { PageShell } from "@/components/PageShell";
import { CardSkeleton, RowsSkeleton } from "@/components/Rows";
import { AccountDossier } from "./AccountDossier";
import { OpportunitiesLedger } from "./OpportunitiesLedger";
import { AccountEditDialog } from "./AccountEditDialog";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

// from — העמוד שממנו נכנסו (פנייה, לוח): כפתור החזרה מחזיר לשם, במקום ״חזרה ללקוחות״.
const backLabel = (from) => (from.startsWith("/inquiries") || from.startsWith("/opportunities") ? "חזרה לפנייה" : from === "/" || from.startsWith("/dashboard") ? "חזרה ללוח" : "חזרה");

// איש הקשר שמוצג בראש התיק: מי שפנה בפנייה האחרונה; אם אין — איש הקשר הראשון של הלקוח.
function mainContact(opportunities, contacts) {
  const last = opportunities[0];
  const c = contacts.find((x) => x.id === last?.requester_contact_id) || (last?.requester_name ? null : contacts[0]);
  return c ? { name: c.full_name, phone: c.phone, email: c.email } : last ? { name: last.requester_name, phone: last.requester_phone, email: last.requester_email } : null;
}

export function AccountDetail({ accountId, from }) {
  const back = { from, to: "/accounts", label: from ? backLabel(from) : "חזרה ללקוחות" };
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
      <PageShell>
        <CardSkeleton lines={2} className="mb-4" />
        <RowsSkeleton rows={4} />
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

  return (
    <PageShell>
      <AccountDossier account={account} contact={mainContact(opportunities, contacts)} back={back} onEdit={() => setEditOpen(true)} />
      <div className="mt-4">
        <OpportunitiesLedger opportunities={opportunities} lecturers={lecturers} />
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