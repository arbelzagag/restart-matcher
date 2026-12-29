// טופס קצר להוספת איש קשר — אותו טופס בעמוד הפנייה ובכרטיס הלקוח. onSubmit(form) — הקורא שומר וסוגר.
import { useState } from "react";
import { Loader2 } from "lucide-react";

const INPUT = "h-8 w-full rounded-md border border-border bg-background/60 px-2.5 text-[13px] text-foreground focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 placeholder:text-right";

export default function ContactForm({ busy, onSubmit, onCancel, className }) {
  const [form, setForm] = useState({ name: "", role: "", phone: "", email: "" });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <form className={className} onSubmit={(e) => { e.preventDefault(); onSubmit(form); }}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2">
        <input className={INPUT} placeholder="שם מלא" value={form.name} onChange={set("name")} aria-label="שם מלא" autoFocus />
        <input className={INPUT} placeholder="תפקיד (לא חובה)" value={form.role} onChange={set("role")} aria-label="תפקיד" />
        <input className={INPUT} placeholder="טלפון" value={form.phone} onChange={set("phone")} dir="ltr" inputMode="tel" aria-label="טלפון" />
        <input className={INPUT} placeholder="אימייל" value={form.email} onChange={set("email")} dir="ltr" inputMode="email" aria-label="אימייל" />
      </div>
      <div className="mt-2 flex items-center justify-end gap-1.5">
        <button type="button" onClick={onCancel} className="btn-ghost !h-8 !px-3 !text-[12.5px]">ביטול</button>
        <button type="submit" disabled={busy || !form.name.trim()} className="btn-primary !h-8 !px-3.5 !text-[12.5px]">
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />} הוספה
        </button>
      </div>
    </form>
  );
}
