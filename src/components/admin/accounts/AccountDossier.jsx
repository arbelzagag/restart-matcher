// שורת פרטי ארגון קומפקטית — זהות, מונה פניות, נקודות קשר וכפתור עריכה.
import { Building2, Phone, Mail, MapPin, Pencil } from "lucide-react";
import { labelOf } from "@/lib/enum-labels";

export function AccountDossier({ account, opportunityCount, onEdit }) {
  const initials = (account.account_name || "").trim().slice(0, 2) || "—";
  const meta = [
    account.customer_type && labelOf("customer_type", account.customer_type),
    account.account_category && labelOf("account_category", account.account_category),
  ].filter(Boolean).join(" • ");

  return (
    <section className="rise-anim flex flex-col gap-6 rounded-2xl border border-[#d6e0e2] bg-white p-7 shadow-[0_6px_24px_rgba(28,44,49,0.07)] md:flex-row md:items-center md:gap-10 md:p-8 lg:p-10">
      {/* זהות */}
      <div className="flex items-center gap-5">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#e3f1f2] shadow-[inset_0_0_0_2px_#00707a] md:h-20 md:w-20">
          <Building2 className="h-8 w-8 text-[#00707a] md:h-10 md:w-10" strokeWidth={1.6} />
        </span>
        <div>
          <div className="text-2xl font-extrabold leading-tight text-[#1c2c31] md:text-3xl">{account.account_name}</div>
          <div className="mt-1 text-base text-[#4d646b] md:text-lg">{meta || "לקוח"}</div>
        </div>
      </div>

      {/* מונה פניות */}
      <span className="inline-flex items-center gap-3 self-start rounded-full bg-[#1c2c31] px-5 py-2.5 text-base font-bold text-white md:self-auto">
        פניות <span className="rounded-full bg-[#00707a] px-3 py-0.5 text-sm">{opportunityCount}</span>
      </span>

      {/* נקודות קשר */}
      <div className="flex flex-1 flex-wrap items-center gap-5 border-t border-[#d6e0e2] pt-5 md:border-x md:border-y-0 md:border-t-0 md:pt-0 md:pr-8 md:pl-8">
        {account.phone && <ContactPoint icon={Phone} text={account.phone} dir="ltr" />}
        {account.email && <ContactPoint icon={Mail} text={account.email} />}
        {account.address && <ContactPoint icon={MapPin} text={account.address} />}
        {!account.phone && !account.email && !account.address && (
          <p className="text-sm text-[#8a9ca1]">אין פרטי קשר — ניתן לעדכן</p>
        )}
      </div>

      {/* כפתור עריכה */}
      <button
        onClick={onEdit}
        className="inline-flex h-12 items-center gap-2.5 self-start rounded-xl bg-[#00707a] px-7 text-base font-bold text-white transition-all hover:bg-[#005a62] hover:shadow-[0_4px_12px_rgba(0,112,122,0.3)] active:bg-[#004a51] md:self-auto"
      >
        <Pencil className="h-5 w-5" /> עדכון פרטי לקוח
      </button>
    </section>
  );
}

function ContactPoint({ icon: Icon, text, dir }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#d6e0e2] bg-[#f3f6f6]">
        <Icon className="h-5 w-5 text-[#00707a]" strokeWidth={2} />
      </span>
      <span className="text-base font-light text-[#2d4249]" dir={dir}>{text}</span>
    </div>
  );
}

export default AccountDossier;