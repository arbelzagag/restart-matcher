// ראש כרטיס הלקוח: חזרה, שם וסוג, פעולות קשר ופנייה חדשה — ומתחת ארבעה נתונים. מה שאין — נשאר ריק.
import { Link } from "@tanstack/react-router";
import { Mail, Phone, Plus } from "lucide-react";
import PageHeader, { BackButton } from "@/components/PageHeader";
import { WhatsAppIcon } from "@/components/admin/LecturerContactButtons";
import { formatDate } from "@/lib/lecturer-format";
import { normalizePhone } from "@/lib/summons";
import { cn } from "@/lib/utils";
import { kindOf } from "./AccountRow";

const Fact = ({ label, value, className }) => (
  <div className="bg-card px-4 py-3 md:px-5">
    <dt className="text-[12.5px] text-muted-foreground">{label}</dt>
    <dd className={cn("m-0 min-h-7 text-[18px] font-bold tabular-nums text-foreground", className)}>{value}</dd>
  </div>
);

export function AccountDossier({ account, contact, summary: s, back }) {
  const phone = normalizePhone(contact?.phone || account.phone);
  const email = contact?.email || account.email;
  const to = contact?.name || account.account_name;
  const kind = kindOf(account);
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <PageHeader
        className="px-4 py-3.5 md:px-5"
        back={<BackButton {...back} />}
        title={<>{account.account_name}{kind && <span className="ms-2.5 inline-block rounded-full bg-board-sales-soft px-2.5 py-0.5 align-middle text-[13px] font-semibold text-board-sales">{kind}</span>}</>}
        actions={
          <>
            {phone && <a href={`tel:+${phone}`} aria-label={`חיוג ל${to}`} className="btn-ghost"><Phone className="h-4 w-4" aria-hidden="true" /><span className="max-sm:hidden">חיוג</span></a>}
            {phone && <a href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer" aria-label={`וואטסאפ ל${to}`} className="btn-ghost"><WhatsAppIcon size={16} /><span className="max-sm:hidden">וואטסאפ</span></a>}
            {email && <a href={`mailto:${email}`} aria-label={`אימייל ל${to}`} className="btn-ghost"><Mail className="h-4 w-4" aria-hidden="true" /><span className="max-sm:hidden">אימייל</span></a>}
            <Link to="/inquiries/new" search={{ accountId: account.id }} className="btn-primary"><Plus className="h-4 w-4" aria-hidden="true" /> פנייה חדשה</Link>
          </>
        }
      />
      <dl className="grid grid-cols-2 gap-px border-t border-border bg-border md:grid-cols-4">
        <Fact label="בטיפול עכשיו" value={s.active} />
        <Fact label="ההרצאה הבאה" value={s.next && formatDate(s.next)} className="text-board-ops" />
        <Fact label="הרצאות שהתקיימו" value={s.completed} />
        <Fact label="ההרצאה האחרונה" value={s.last && formatDate(s.last)} />
      </dl>
    </section>
  );
}

export default AccountDossier;
