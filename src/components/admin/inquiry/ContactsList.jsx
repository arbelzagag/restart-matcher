import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mail, Phone, Plus, Star, X } from "lucide-react";
import { toast } from "sonner";
import { adminListContacts, adminAddContact, adminSetPrimaryContact, adminRemoveContact } from "@/lib/contacts-fns";
import { actionErrorText } from "@/lib/action-error";

const INPUT = "h-8 w-full rounded-md border border-border bg-background/60 px-2.5 text-[13px] text-foreground focus:border-primary focus:outline-none";
const errOf = (res) => Object.values(res?.errors || {})[0] || "הפעולה נכשלה, נסו שוב";

// אנשי קשר נוספים של הלקוח בפנייה: רשימה קצרה, הוספה, הפיכה לראשי והסרה. הראשי הוא מי שבלוח ובהודעות.
// onChanged — רענון הפנייה אחרי החלפת ראשי (פרטי הלקוח למעלה מתעדכנים).
export default function ContactsList({ opportunityId, onChanged }) {
  const list = useServerFn(adminListContacts);
  const add = useServerFn(adminAddContact);
  const setPrimary = useServerFn(adminSetPrimaryContact);
  const remove = useServerFn(adminRemoveContact);
  const [contacts, setContacts] = useState(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState("");
  const [form, setForm] = useState({ name: "", role: "", phone: "", email: "" });

  useEffect(() => {
    list({ data: { opportunityId } }).then((r) => setContacts(r.contacts)).catch(() => setContacts([]));
  }, [opportunityId]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (key, fn, okText, after) => {
    setBusy(key);
    const res = await fn().catch((e) => ({ ok: false, errors: { _form: actionErrorText(e) } }));
    setBusy("");
    if (res?.ok === false) return toast.error(errOf(res));
    setContacts(res.contacts);
    if (okText) toast.success(okText);
    after?.();
  };

  if (!contacts) return null;
  const extras = contacts.filter((c) => !c.primary);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="border-t border-border/60 px-4 pb-3 pt-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-semibold text-muted-foreground">אנשי קשר נוספים{extras.length ? ` · ${extras.length}` : ""}</span>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> הוספת איש קשר
          </button>
        )}
      </div>

      {extras.map((c) => (
        <div key={c.id} className="mt-2 flex items-start justify-between gap-2 rounded-lg bg-muted/45 px-3 py-2">
          <div className="min-w-0">
            <p className="text-[13.5px] font-medium text-foreground">{c.name}{c.role && <span className="font-normal text-muted-foreground"> · {c.role}</span>}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[12px] text-muted-foreground">
              {c.phone && <a href={`tel:${c.phone}`} dir="ltr" className="inline-flex items-center gap-1 hover:text-primary"><Phone className="h-3 w-3" aria-hidden="true" />{c.phone}</a>}
              {c.email && <a href={`mailto:${c.email}`} dir="ltr" className="inline-flex items-center gap-1 hover:text-primary"><Mail className="h-3 w-3" aria-hidden="true" />{c.email}</a>}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" disabled={!!busy} title="הפיכה לאיש קשר ראשי" aria-label={`הפיכת ${c.name} לאיש קשר ראשי`}
              onClick={() => run(`p${c.id}`, () => setPrimary({ data: { opportunityId, contactId: c.id } }), `${c.name} הוא עכשיו איש הקשר הראשי`, onChanged)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-card hover:text-primary">
              {busy === `p${c.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Star className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
            <button type="button" disabled={!!busy} title="הסרה" aria-label={`הסרת ${c.name}`}
              onClick={() => run(`r${c.id}`, () => remove({ data: { opportunityId, contactId: c.id } }), "איש הקשר הוסר")}
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-card hover:text-destructive">
              {busy === `r${c.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      ))}

      {adding && (
        <form
          className="mt-2 space-y-2 rounded-lg border border-border p-3"
          onSubmit={(e) => {
            e.preventDefault();
            run("add", () => add({ data: { opportunityId, ...form } }), "איש הקשר נוסף", () => { setAdding(false); setForm({ name: "", role: "", phone: "", email: "" }); });
          }}
        >
          <div className="grid gap-2 sm:grid-cols-2">
            <input className={INPUT} placeholder="שם מלא" value={form.name} onChange={set("name")} aria-label="שם מלא" autoFocus />
            <input className={INPUT} placeholder="תפקיד (לא חובה)" value={form.role} onChange={set("role")} aria-label="תפקיד" />
            <input className={INPUT} placeholder="טלפון" value={form.phone} onChange={set("phone")} dir="ltr" aria-label="טלפון" />
            <input className={INPUT} placeholder="אימייל" value={form.email} onChange={set("email")} dir="ltr" aria-label="אימייל" />
          </div>
          <div className="flex items-center justify-end gap-1.5">
            <button type="button" onClick={() => setAdding(false)} className="btn-ghost !h-8 !px-3 !text-[12.5px]">ביטול</button>
            <button type="submit" disabled={busy === "add" || !form.name.trim()} className="btn-primary !h-8 !px-3.5 !text-[12.5px]">
              {busy === "add" && <Loader2 className="h-3.5 w-3.5 animate-spin" />} הוספה
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
