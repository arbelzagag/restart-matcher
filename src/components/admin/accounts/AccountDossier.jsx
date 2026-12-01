// שורת פרטי ארגון קומפקטית — זהות, מונה פניות, נקודות קשר, פרטי רישום וכפתור עריכה.
import { Building2, Phone, Mail, MapPin, Globe, Pencil, Hash } from "lucide-react";
import { labelOf } from "@/lib/enum-labels";
import { normalizeWebsite } from "@/lib/account-validation";

export function AccountDossier({ account, opportunityCount, onEdit }) {
  const meta = [
    account.customer_type && labelOf("customer_type", account.customer_type),
    account.account_category && labelOf("account_category", account.account_category),
  ].filter(Boolean).join(" • ");

  const regTypeLabel = account.registration_number_type
    ? labelOf("registration_number_type", account.registration_number_type)
    : "";
  const industries = Array.isArray(account.industry) ? account.industry : [];
  const industryLabels = industries.map((v) => labelOf("industry", v)).filter(Boolean);
  const website = normalizeWebsite(account.website_domain);

  return (
    <section className="rise-anim rounded-2xl border border-[#d6e0e2] bg-white p-6 shadow-[0_6px_24px_rgba(28,44,49,0.07)] md:p-8">
      {/* שורה עליונה: זהות + מונה + עריכה */}
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-5">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#e3f1f2] shadow-[inset_0_0_0_2px_#00707a] md:h-20 md:w-20">
            <Building2 className="h-8 w-8 text-[#00707a] md:h-10 md:w-10" strokeWidth={1.6} />
          </span>
          <div>
            <div className="text-2xl font-extrabold leading-tight text-[#1c2c31] md:text-3xl">{account.account_name}</div>
            <div className="mt-1 text-base text-[#4d646b]">{meta || "לקוח"}</div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-3 rounded-full bg-[#1c2c31] px-5 py-2.5 text-base font-bold text-white">
            פניות <span className="rounded-full bg-[#00707a] px-3 py-0.5 text-sm">{opportunityCount}</span>
          </span>
          <button
            onClick={onEdit}
            className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-[#00707a] px-7 text-base font-bold text-white transition-all hover:bg-[#005a62] hover:shadow-[0_4px_12px_rgba(0,112,122,0.3)] active:bg-[#004a51]"
          >
            <Pencil className="h-5 w-5" /> עדכון פרטי לקוח
          </button>
        </div>
      </div>

      {/* נקודות קשר + פרטי רישום */}
      <div className="mt-6 grid gap-x-8 gap-y-4 border-t border-[#d6e0e2] pt-6 sm:grid-cols-2 lg:grid-cols-3">
        {account.phone && (
          <Detail icon={Phone} label="טלפון" value={account.phone} dir="ltr" href={`tel:${account.phone}`} />
        )}
        {account.email && (
          <Detail icon={Mail} label="אימייל" value={account.email} href={`mailto:${account.email}`} />
        )}
        {account.address && (
          <Detail icon={MapPin} label="כתובת" value={account.address} />
        )}
        {account.registration_number && (
          <Detail icon={Hash} label={regTypeLabel || "מספר רישום"} value={account.registration_number} dir="ltr" />
        )}
        {website && (
          <Detail icon={Globe} label="אתר" value={account.website_domain} href={website} external />
        )}
        {industryLabels.length > 0 && (
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#d6e0e2] bg-[#f3f6f6]">
              <Building2 className="h-5 w-5 text-[#00707a]" strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#8a9ca1]">תחום עיסוק</div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {industryLabels.map((l) => (
                  <span key={l} className="rounded-md bg-[#e3f1f2] px-2 py-0.5 text-sm font-semibold text-[#00707a]">{l}</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function Detail({ icon: Icon, label, value, dir, href, external }) {
  const content = (
    <>
      <span className="text-xs font-semibold text-[#8a9ca1]">{label}</span>
      <span className="block text-base font-light text-[#2d4249] transition-colors group-hover:text-[#00707a]" dir={dir}>{value}</span>
    </>
  );
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#d6e0e2] bg-[#f3f6f6]">
        <Icon className="h-5 w-5 text-[#00707a]" strokeWidth={2} />
      </span>
      <div className="min-w-0 pt-0.5">
        {href ? (
          <a href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} className="group block">
            {content}
          </a>
        ) : (
          content
        )}
      </div>
    </div>
  );
}

export default AccountDossier;