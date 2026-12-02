// אזור אנשי הקשר — כרטיסיות עם ראשי תיבות ופרטי התקשרות.
import { Users } from "lucide-react";
import { labelOf } from "@/lib/enum-labels";

export function ContactsSection({ contacts }) {
  return (
    <section className="rise-anim rounded-3xl border border-slate-200 bg-white p-8 shadow-[0_16px_44px_rgba(15,23,42,0.06)] md:p-10">
      <div className="mb-7 flex items-center gap-3">
        <Users className="h-8 w-8 text-emerald-600" strokeWidth={2} />
        <h3 className="text-2xl font-bold text-slate-900 md:text-[30px]">אנשי קשר ({contacts.length})</h3>
      </div>
      {contacts.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-sm text-slate-400">אין אנשי קשר משויכים</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {contacts.map((c) => {
            const initials = (c.full_name || "").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("");
            return (
              <div key={c.id} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-slate-900 text-lg font-bold text-white">
                  {initials || "—"}
                </span>
                <div className="min-w-0">
                  <b className="block text-lg font-bold text-slate-900">{c.full_name}</b>
                  {c.job_title && <small className="mt-0.5 block text-sm font-light text-slate-500">{labelOf("job_title", c.job_title)}</small>}
                  {c.phone && <small className="block text-sm font-light text-slate-500" dir="ltr">{c.phone}</small>}
                  {c.email && <small className="block truncate text-sm font-light text-slate-500">{c.email}</small>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default ContactsSection;