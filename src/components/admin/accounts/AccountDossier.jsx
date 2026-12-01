// כותרת תיק הלקוח — זהות הארגון ופרטי הקשר המרכזיים.
import { Building2, Phone, Mail, MapPin, Pencil } from "lucide-react";
import { labelOf } from "@/lib/enum-labels";

export function AccountDossier({ account, opportunityCount, onEdit }) {
  const initials = (account.account_name || "").trim().slice(0, 2) || "—";

  return (
    <section className="rise-anim overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_60px_rgba(15,23,42,0.08),0_2px_6px_rgba(15,23,42,0.04)]">
      <div className="grid md:grid-cols-2">
        {/* זהות */}
        <div className="flex items-start gap-6 p-8 md:p-10">
          <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[26px] bg-emerald-50 shadow-[inset_0_0_0_2px_#A7F3D0]">
            <Building2 className="h-11 w-11 text-emerald-600" strokeWidth={1.6} />
          </span>
          <div className="min-w-0">
            <h2 className="text-3xl font-bold leading-tight text-slate-900 md:text-[40px]">{account.account_name}</h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {account.customer_type && (
                <span className="text-sm font-medium text-slate-500">{labelOf("customer_type", account.customer_type)}</span>
              )}
              {account.account_category && (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="text-sm font-medium text-slate-500">{labelOf("account_category", account.account_category)}</span>
                </>
              )}
            </div>
            <div className="mt-5 inline-flex items-center gap-3 rounded-full bg-slate-900 px-6 py-2.5 text-base font-bold text-white">
              פניות <span className="rounded-full bg-emerald-600 px-4 py-0.5 text-sm">{opportunityCount}</span>
            </div>
          </div>
        </div>

        {/* פרטי קשר */}
        <div className="flex flex-col justify-center gap-5 border-t border-slate-200 bg-slate-50 p-8 md:border-r md:border-t-0 md:p-10">
          {account.phone && (
            <ContactPoint icon={Phone} text={account.phone} dir="ltr" />
          )}
          {account.email && (
            <ContactPoint icon={Mail} text={account.email} />
          )}
          {account.address && (
            <ContactPoint icon={MapPin} text={account.address} />
          )}
          {!account.phone && !account.email && !account.address && (
            <p className="text-sm text-slate-400">אין פרטי קשר מלאים. לחץ על עדכון פרטים.</p>
          )}
        </div>
      </div>

      <button
        onClick={onEdit}
        className="flex w-full items-center justify-center gap-2 border-t border-slate-200 py-3.5 text-sm font-semibold text-emerald-600 transition-colors hover:bg-emerald-50"
      >
        <Pencil className="h-4 w-4" /> עדכון פרטי לקוח
      </button>
    </section>
  );
}

function ContactPoint({ icon: Icon, text, dir }) {
  return (
    <div className="flex items-center gap-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white">
        <Icon className="h-5 w-5 text-emerald-600" strokeWidth={2} />
      </span>
      <span className="text-lg font-light text-slate-700" dir={dir}>{text}</span>
    </div>
  );
}

export default AccountDossier;