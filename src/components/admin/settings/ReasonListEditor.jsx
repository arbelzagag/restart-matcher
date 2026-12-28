import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Save, Trash2, Undo2, Lock } from "lucide-react";
import { toast } from "sonner";
import { saveReasonList } from "@/lib/settings-fns";
import { REASON_LISTS } from "@/lib/answer-reasons";

const inputCls = "h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 text-[14px] focus:border-primary focus:outline-none";

// עריכת רשימת סיבות: שינוי שם, הוספה והסרה. סיבה שהוסרה נשמרת מוסתרת, כדי שדוחות ישנים ימשיכו להציג אותה בשמה.
// הפריט הקבוע בסוף (״אחר״ / ״תיקון טעות״) לא נמחק.
export default function ReasonListEditor({ kind, initial }) {
  const save = useServerFn(saveReasonList);
  const queryClient = useQueryClient();
  const { title, help } = REASON_LISTS[kind];
  const [rows, setRows] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (i, patch) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const fixedAt = rows.findIndex((x) => x.fixed);
  const add = () => setRows((r) => {
    const at = fixedAt < 0 ? r.length : fixedAt;
    return [...r.slice(0, at), { label: "" }, ...r.slice(at)];
  });
  // סיבה חדשה שעוד לא נשמרה — נמחקת לגמרי; סיבה קיימת — מוסתרת.
  const remove = (i) => setRows((r) => (r[i].key ? r.map((x, j) => (j === i ? { ...x, hidden: true } : x)) : r.filter((_, j) => j !== i)));
  const empty = rows.some((x) => !x.hidden && !x.label.trim());

  const onSave = async () => {
    setBusy(true);
    const res = await save({ data: { kind, items: rows.filter((x) => x.label.trim()).map(({ key, label, hidden }) => ({ ...(key ? { key } : {}), label, ...(hidden ? { hidden } : {}) })) } }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      setRows(res.items);
      queryClient.invalidateQueries({ queryKey: ["reason-lists"] });
      toast.success("הרשימה נשמרה");
    } else toast.error(Object.values(res?.errors || {})[0] || "הרשימה לא נשמרה — נסו שוב");
  };

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h3 className="text-[16px] font-bold text-foreground">{title}</h3>
      <p className="mt-0.5 text-[13.5px] text-muted-foreground">{help}</p>
      <ul className="mt-3 max-w-[560px] space-y-2">
        {rows.map((r, i) => (
          <li key={r.key || `new-${i}`} className={`flex items-center gap-2 ${r.hidden ? "opacity-60" : ""}`}>
            {r.fixed ? (
              <span className="flex h-9 flex-1 items-center gap-2 rounded-lg bg-muted/50 px-2.5 text-[14px] font-semibold"><Lock className="h-3.5 w-3.5 text-muted-foreground" /> {r.label}</span>
            ) : r.hidden ? (
              <span className="flex h-9 flex-1 items-center px-2.5 text-[14px] line-through">{r.label}</span>
            ) : (
              <input aria-label={`סיבה ${i + 1}`} value={r.label} maxLength={60} onChange={(e) => set(i, { label: e.target.value })} placeholder="שם הסיבה" className={inputCls} />
            )}
            {!r.fixed && (r.hidden ? (
              <button type="button" onClick={() => set(i, { hidden: false })} className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-[13px] font-semibold text-primary hover:bg-muted"><Undo2 className="h-4 w-4" /> החזרה</button>
            ) : (
              <button type="button" aria-label={`הסרת ${r.label || "הסיבה"}`} onClick={() => remove(i)} className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"><Trash2 className="h-4 w-4" /></button>
            ))}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={add} className="inline-flex h-9 items-center gap-1 rounded-lg border border-dashed border-border px-3 text-[14px] font-semibold hover:border-primary"><Plus className="h-4 w-4" /> סיבה חדשה</button>
        <button type="button" onClick={onSave} disabled={busy || empty} className="btn-primary h-9 px-4 text-[14px] disabled:opacity-40">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} שמירה
        </button>
      </div>
      {rows.some((x) => x.hidden) && <p className="mt-2 text-[12.5px] text-muted-foreground">סיבה שהוסרה לא תוצג יותר לבחירה, אבל דוחות ישנים ימשיכו להציג אותה.</p>}
    </section>
  );
}
