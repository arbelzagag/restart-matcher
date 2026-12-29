// אנשי הקשר של הלקוח: הראשי עם ★, הוספה, החלפת ראשי והסרה — אותן פעולות ואותם נתונים כמו בעמוד הפנייה.
import { useState } from "react";
import { Loader2, MoreVertical, Plus, Star } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import ContactValue from "@/components/ContactValue";
import ContactForm from "@/components/admin/ContactForm";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { adminAddContact, adminRemoveContact, adminSetPrimaryContact } from "@/lib/contacts-fns";
import SideCard from "./SideCard";

export default function AccountContacts({ accountId, contacts, onContacts, onSaveContact }) {
  const add = useServerFn(adminAddContact);
  const setPrimary = useServerFn(adminSetPrimaryContact);
  const remove = useServerFn(adminRemoveContact);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState("");

  const run = async (key, fn, okText) => {
    setBusy(key);
    const res = await fn().catch((e) => ({ ok: false, errors: { _form: e.message } }));
    setBusy("");
    if (!res?.ok) return toast.error(Object.values(res?.errors || {})[0] || "הפעולה נכשלה, כדאי לנסות שוב");
    onContacts(res.contacts);
    toast.success(okText);
    setAdding(false);
  };

  return (
    <SideCard
      id="account-contacts"
      title="אנשי קשר"
      action={!adding && (
        <button type="button" onClick={() => setAdding(true)} className="-me-2 inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-primary transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
          <Plus className="h-4 w-4" aria-hidden="true" /> הוספה
        </button>
      )}
    >
      {adding && <ContactForm busy={busy === "add"} onCancel={() => setAdding(false)} onSubmit={(form) => run("add", () => add({ data: { accountId, ...form } }), "איש הקשר נוסף")} className="mb-2 rounded-lg border border-border p-3" />}
      {!contacts.length && !adding && <p className="text-[13.5px] text-muted-foreground">עדיין אין אנשי קשר</p>}
      <ul className="divide-y divide-border/70">
        {contacts.map((c) => (
          <li key={c.id} className="flex items-start gap-2 py-2.5 first:pt-1 last:pb-0">
            <div className="min-w-0 flex-1 text-[13.5px]">
              <p className="flex min-h-6 flex-wrap items-center gap-x-1.5">
                <span className="font-semibold text-foreground">{c.name || "איש קשר"}</span>
                {c.primary && contacts.length > 1 && <Star className="h-3.5 w-3.5 shrink-0 fill-current text-board-pref" aria-label="איש הקשר הראשי" />}
                {c.role && <span className="text-[12.5px] text-muted-foreground">{c.role}</span>}
              </p>
              {["phone", "email"].map((kind) => c[kind] && (
                <div key={kind}><ContactValue kind={kind} value={c[kind]} name={c.name || "איש קשר"} onSave={(v) => onSaveContact(c, { [kind]: v })} className="!min-h-6 text-muted-foreground" /></div>
              ))}
            </div>
            {!c.primary && (
              <DropdownMenu modal={false} dir="rtl">
                <DropdownMenuTrigger asChild>
                  <button type="button" disabled={!!busy} aria-label={`פעולות: ${c.name}`} className="-me-1.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                    {busy === c.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <MoreVertical className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => run(c.id, () => setPrimary({ data: { accountId, contactId: c.id } }), `${c.name} — איש הקשר הראשי`)} className="text-[14px]">הפיכה לראשי</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => run(c.id, () => remove({ data: { accountId, contactId: c.id } }), "איש הקשר הוסר")} className="text-[14px]">הסרה</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </li>
        ))}
      </ul>
    </SideCard>
  );
}
