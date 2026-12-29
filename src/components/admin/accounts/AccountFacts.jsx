// פרטי הארגון — רק מה שמולא. טלפון ואימייל של הארגון מוצגים כשהם שונים מאלה של איש הקשר הראשי.
import { labelOf } from "@/lib/enum-labels";
import { normalizeWebsite } from "@/lib/account-validation";
import { formatIlPhone } from "@/lib/phone-format";
import SideCard, { EditIcon } from "./SideCard";

const LINK = "break-all text-primary hover:underline";

export default function AccountFacts({ account: a, contact, onEdit }) {
  const individual = a.customer_type === "individual";
  const website = normalizeWebsite(a.website_domain);
  const industries = (Array.isArray(a.industry) ? a.industry : []).map((v) => labelOf("industry", v)).filter(Boolean);
  const rows = [
    ["סוג", (a.account_category && labelOf("account_category", a.account_category)) || (a.customer_type && labelOf("customer_type", a.customer_type))],
    ["תחום עיסוק", industries.join(" · ")],
    ["כתובת", a.address],
    ["אתר", website && <a href={website} target="_blank" rel="noopener noreferrer" className={LINK}><bdi dir="ltr">{a.website_domain}</bdi></a>],
    ["טלפון", a.phone && a.phone !== contact?.phone && <a href={`tel:${a.phone}`} className={LINK}><bdi dir="ltr">{formatIlPhone(a.phone)}</bdi></a>],
    ["אימייל", a.email && a.email !== contact?.email && <a href={`mailto:${a.email}`} className={LINK}><bdi dir="ltr">{a.email}</bdi></a>],
    [(a.registration_number_type && labelOf("registration_number_type", a.registration_number_type)) || "מספר רישום", a.registration_number && <bdi dir="ltr">{a.registration_number}</bdi>],
  ].filter(([, value]) => value);
  return (
    <SideCard id="account-facts" title={individual ? "פרטי הלקוח" : "פרטי הארגון"} action={<EditIcon label="עריכת הפרטים" onClick={onEdit} />}>
      {rows.length ? (
        <dl className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-2 gap-y-2 text-[13.5px]">
          {rows.map(([label, value]) => (
            <div key={label} className="contents"><dt className="text-muted-foreground">{label}</dt><dd className="m-0 break-words text-foreground">{value}</dd></div>
          ))}
        </dl>
      ) : <p className="text-[13.5px] text-muted-foreground">עדיין לא מולאו פרטים</p>}
    </SideCard>
  );
}
