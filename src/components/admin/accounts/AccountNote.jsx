// ״על הלקוח״ — הערה קבועה, מוצגת גם בטבלת הלקוחות. לחיצה על הטקסט או על העיפרון פותחת עריכה.
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { accountNoteOf, withAccountNote } from "@/lib/account-note";
import { adminSaveRecord } from "@/lib/data-fns";
import SideCard, { EditIcon } from "./SideCard";

export default function AccountNote({ account, onSaved }) {
  const note = accountNoteOf(account);
  const [text, setText] = useState(null); // null — לא בעריכה
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const res = await adminSaveRecord({ data: { entity: "Account", id: account.id, data: { internal_notes: withAccountNote(account, text) } } }).catch((e) => ({ ok: false, errors: { _form: e.message } }));
    setBusy(false);
    if (!res.ok) return toast.error("ההערה לא נשמרה", { description: Object.values(res.errors || {})[0] });
    onSaved(res.record);
    setText(null);
    toast.success("ההערה נשמרה");
  };
  return (
    <SideCard id="account-note" title="על הלקוח" action={text === null && note && <EditIcon label="עריכת ההערה" onClick={() => setText(note)} />}>
      {text !== null ? (
        <>
          <Textarea autoFocus aria-labelledby="account-note" value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={2000} placeholder="מה חשוב לזכור על הלקוח הזה" className="text-[14px]" />
          <div className="mt-2 flex justify-end gap-1.5">
            <button type="button" onClick={() => setText(null)} className="btn-ghost !h-8 !px-3 !text-[13px]">ביטול</button>
            <button type="button" onClick={save} disabled={busy} className="btn-primary !h-8 !px-3.5 !text-[13px]">{busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}שמירה</button>
          </div>
        </>
      ) : note ? (
        <p className="whitespace-pre-line break-words text-[14px] leading-relaxed text-foreground">{note}</p>
      ) : (
        <button type="button" onClick={() => setText("")} className="min-h-8 rounded text-start text-[13.5px] text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">מה חשוב לזכור? אפשר לכתוב כאן</button>
      )}
    </SideCard>
  );
}
