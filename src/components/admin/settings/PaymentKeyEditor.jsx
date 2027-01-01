import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { savePaymentKey } from "@/lib/settings-fns";
import { MAX_TIERS, tiersError, tierText } from "@/lib/payment-split";

const toEdit = (tiers) => tiers.map((t) => ({ upTo: t.upTo == null ? "" : String(t.upTo), lecturerPct: String(t.lecturerPct) }));
const toWork = (rows) => rows.map((r, i) => ({ upTo: i === rows.length - 1 ? Infinity : Number(r.upTo), lecturerPct: r.lecturerPct === "" ? NaN : Number(r.lecturerPct) }));
const inputCls = "w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-right text-[14px] font-semibold tabular-nums focus:border-primary focus:outline-none";

// עריכת המפתח הקבוע: לכל מדרגה — עד איזה מחיר, וכמה אחוז למרצה. העמותה מקבלת את השאר.
// המדרגה האחרונה תמיד ״מעל״ — בלי גבול עליון.
export default function PaymentKeyEditor({ initial, defaults }) {
  const save = useServerFn(savePaymentKey);
  const [rows, setRows] = useState(() => toEdit(initial));
  const [busy, setBusy] = useState(false);
  const work = toWork(rows);
  const error = tiersError(work);
  const set = (i, k, v) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  const add = () => setRows((r) => {
    // מדרגה חדשה נוספת לפני האחרונה, עם גבול גבוה מהמדרגה שלפניה.
    const before = r.length > 1 ? Number(r[r.length - 2].upTo) || 0 : 0;
    return [...r.slice(0, -1), { upTo: String(before + 1000), lecturerPct: r[r.length - 1].lecturerPct }, r[r.length - 1]];
  });
  const remove = (i) => setRows((r) => r.filter((_, j) => j !== i));

  const onSave = async () => {
    setBusy(true);
    const res = await save({ data: { tiers: work.map((t, i) => ({ upTo: i === work.length - 1 ? null : t.upTo, lecturerPct: t.lecturerPct })) } }).catch(() => null);
    setBusy(false);
    if (res?.ok) toast.success("המפתח נשמר. הוא יחול על כל שיבוץ חדש");
    else toast.error(Object.values(res?.errors || {})[0] || "המפתח לא נשמר — נסו שוב");
  };

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="text-[18px] font-bold text-foreground">מפתח תשלומים</h2>
      <p className="mt-0.5 text-[13.5px] text-muted-foreground">
        איך המחיר שהלקוח משלם מתחלק בין המרצה לעמותה. המפתח חל על כל שיבוץ חדש, ובחלון השיבוץ אפשר לשנות אותו להזדמנות אחת בלבד.
        שיבוצים שכבר נעשו לא משתנים.
      </p>

      <div className="mt-4 max-w-[560px] space-y-2">
        <div className="grid grid-cols-[230px_110px_80px_32px] gap-x-6 px-2 text-[12px] font-semibold text-muted-foreground">
          <span>מחיר ללקוח</span><span>למרצה</span><span>לעמותה</span><span className="w-8" />
        </div>
        {rows.map((r, i) => {
          const last = i === rows.length - 1;
          const pct = Number(r.lecturerPct);
          return (
            <div key={i} className="grid grid-cols-[230px_110px_80px_32px] items-center gap-x-6 rounded-lg bg-muted/40 p-2">
              {last ? (
                <span className="text-[14px] font-semibold text-foreground">{rows.length === 1 ? "כל מחיר" : `מעל ${Number(rows[i - 1].upTo || 0).toLocaleString("en-US")} ₪`}</span>
              ) : (
                <label className="flex items-center gap-1.5 whitespace-nowrap text-[13px] text-muted-foreground">
                  {i === 0 ? "עד" : `מ־${(Number(rows[i - 1].upTo || 0) + 1).toLocaleString("en-US")} עד`}
                  <input aria-label={`גבול עליון מדרגה ${i + 1}`} type="number" min={1} dir="ltr" inputMode="numeric" value={r.upTo}
                    onChange={(e) => set(i, "upTo", e.target.value)} className={inputCls} />
                  ₪
                </label>
              )}
              <label className="flex items-center gap-1 text-[13px] text-muted-foreground">
                <input aria-label={`אחוז למרצה מדרגה ${i + 1}`} type="number" min={0} max={100} dir="ltr" inputMode="numeric" value={r.lecturerPct}
                  onChange={(e) => set(i, "lecturerPct", e.target.value)} className={inputCls} />%
              </label>
              <span className="text-[14px] font-semibold tabular-nums text-muted-foreground">
                {Number.isFinite(pct) && pct >= 0 && pct <= 100 ? `${100 - pct}%` : "—"}
              </span>
              <button type="button" onClick={() => remove(i)} disabled={rows.length === 1 || last} aria-label={`מחיקת מדרגה ${i + 1}`}
                className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:invisible">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>

      {error
        ? <p role="alert" className="mt-2 text-[13px] font-semibold text-destructive">{error}</p>
        : (
          <ul className="mt-2 space-y-0.5 text-[13px] text-muted-foreground">
            {work.map((t, i) => <li key={i}>{tierText(t, work)}</li>)}
          </ul>
        )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={add} disabled={rows.length >= MAX_TIERS} className="btn-ghost h-9 text-[13.5px]">
          <Plus className="h-4 w-4" /> הוספת מדרגה
        </button>
        <button type="button" onClick={() => setRows(toEdit(defaults))} className="btn-ghost h-9 text-[13.5px]">
          <RotateCcw className="h-4 w-4" /> חזרה למפתח המקורי
        </button>
        <button type="button" onClick={onSave} disabled={busy || !!error} className="btn-primary mr-auto h-9 text-[14px]">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} שמירת המפתח
        </button>
      </div>
    </section>
  );
}
