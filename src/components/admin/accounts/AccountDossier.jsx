// ראש תיק הלקוח: חזרה, השם פעם אחת, עריכה משמאל — ומתחת איש הקשר ופרטי הארגון שקיימים.
import { Pencil } from "lucide-react";
import PageHeader, { BackButton } from "@/components/PageHeader";
import { labelOf } from "@/lib/enum-labels";
import { normalizeWebsite } from "@/lib/account-validation";
import { formatIlPhone } from "@/lib/phone-format";

export function AccountDossier({ account, contact, back, onEdit }) {
  const phone = contact?.phone || account.phone;
  const email = contact?.email || account.email;
  const website = normalizeWebsite(account.website_domain);
  const industries = (Array.isArray(account.industry) ? account.industry : []).map((v) => labelOf("industry", v)).filter(Boolean);
  const type = [
    account.customer_type && labelOf("customer_type", account.customer_type),
    account.account_category && labelOf("account_category", account.account_category),
  ].filter(Boolean).join(" · ");
  const cells = [
    contact?.name && ["איש קשר", <b className="font-semibold">{contact.name}</b>],
    phone && ["טלפון", <a href={`tel:${phone}`} dir="ltr" className="hover:text-primary hover:underline">{formatIlPhone(phone) || phone}</a>],
    email && ["אימייל", <a href={`mailto:${email}`} dir="ltr" className="hover:text-primary hover:underline">{email}</a>],
    account.address && ["כתובת", account.address],
    type && ["סוג לקוח", type],
    industries.length > 0 && ["תחום עיסוק", industries.join(" · ")],
    account.registration_number && [(account.registration_number_type && labelOf("registration_number_type", account.registration_number_type)) || "מספר רישום", <span dir="ltr">{account.registration_number}</span>],
    website && ["אתר", <a href={website} target="_blank" rel="noopener noreferrer" dir="ltr" className="hover:text-primary hover:underline">{account.website_domain}</a>],
  ].filter(Boolean);

  return (
    <section className="rounded-xl border border-border bg-card px-4 py-4 md:px-5">
      <PageHeader
        back={<BackButton {...back} />}
        title={account.account_name}
        actions={
          <button type="button" onClick={onEdit} className="btn-ghost">
            <Pencil className="h-4 w-4" aria-hidden="true" /> עריכה
          </button>
        }
      />
      {cells.length > 0 && (
        <dl className="mt-4 flex flex-wrap gap-x-9 gap-y-3 text-[14.5px] text-foreground">
          {cells.map(([label, value]) => (
            <div key={label} className="min-w-0 max-w-full">
              <dt className="text-[12.5px] text-muted-foreground">{label}</dt>
              <dd className="m-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

export default AccountDossier;
