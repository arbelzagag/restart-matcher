import { useId, useState } from "react";
import { Pencil, RotateCcw } from "lucide-react";
import { fmtMoney } from "@/lib/client-confirmation";
import { tierText, defaultLecturerFee, splitOf, lecturerFeeError } from "@/lib/payment-split";
import { cn } from "@/lib/utils";

const str = (v) => String(v ?? "").trim();

// חלוקת התשלום בין המרצה לעמותה, לפי המפתח הקבוע.
// ״שינוי להזדמנות הזו״ פותח שדה לתגמול אחר למרצה (בשקלים או באחוזים) — נשמר רק בהזדמנות הזו.
export default function PaymentSplit({ price, free, volunteer, lecturerFee, setLecturerFee, offeredFee, tiers }) {
  const id = useId();
  // editing — נפתח שדה לתגמול גם לפני שהוקלד סכום (למשל בהרצאה ללא חיוב ללקוח).
  const [editing, setEditing] = useState(false);
  const custom = editing || str(lecturerFee) !== "";
  const hasPrice = str(price) !== "" && !free;
  const split = hasPrice && tiers ? splitOf(price, custom ? lecturerFee : null, tiers) : null;
  const error = lecturerFeeError(hasPrice ? price : null, lecturerFee);

  if (volunteer) {
    return <Box><p className="text-[13px] text-muted-foreground">הרצאה בהתנדבות, בלי תגמול למרצה</p></Box>;
  }

  const startEdit = () => { setEditing(true); setLecturerFee(split ? String(split.lecturer) : ""); };
  const setPct = (pct) => {
    const n = Number(pct);
    if (str(pct) === "" || !Number.isFinite(n)) return setLecturerFee("");
    setLecturerFee(String(Math.round((Number(price) * Math.min(Math.max(n, 0), 100)) / 100)));
  };

  return (
    <Box
      action={!custom && (hasPrice || free) && (
        <button type="button" onClick={startEdit} className="flex items-center gap-1 text-[12.5px] font-semibold text-primary hover:underline">
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> {free ? "הזנת תגמול למרצה" : "שינוי להזדמנות הזו"}
        </button>
      )}
    >
      {!hasPrice && !free && <p className="text-[13px] text-muted-foreground">החלוקה תוצג אחרי הזנת המחיר</p>}
      {free && !custom && <p className="text-[13px] text-muted-foreground">הלקוח לא משלם על ההרצאה, ולכן אין חלוקה. התגמול למרצה ייקבע בתיאום, או שאפשר להזין אותו כאן</p>}

      {split && !error && (
        <>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-amber-200" aria-hidden="true">
            <div className="bg-primary" style={{ width: `${Math.min(split.lecturerPct, 100)}%` }} />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Share label="למרצה" amount={split.lecturer} pct={split.lecturerPct} dot="bg-primary" />
            <Share label="לעמותה" amount={split.association} pct={100 - split.lecturerPct} dot="bg-amber-300" />
          </div>
        </>
      )}

      {custom && (
        <div className="mt-3 rounded-lg bg-primary/5 p-2.5">
          <div className="flex flex-wrap items-end gap-3">
            <label htmlFor={`${id}-fee`} className="text-[12px] font-semibold text-muted-foreground">
              תגמול למרצה בהזדמנות הזו
              <span className="mt-0.5 flex w-32 items-center gap-1 border-b border-border bg-transparent focus-within:border-primary">
                <span className="text-[14px]" aria-hidden="true">₪</span>
                <input id={`${id}-fee`} type="number" min={0} dir="ltr" inputMode="decimal" value={lecturerFee}
                  onChange={(e) => setLecturerFee(e.target.value)}
                  className="w-full border-0 bg-transparent py-1 text-right text-[15px] font-semibold tabular-nums text-foreground focus:outline-none" />
              </span>
            </label>
            {hasPrice && (
              <label htmlFor={`${id}-pct`} className="text-[12px] font-semibold text-muted-foreground">
                או באחוזים
                <span className="mt-0.5 flex w-20 items-center gap-1 border-b border-border focus-within:border-primary">
                  <input id={`${id}-pct`} type="number" min={0} max={100} dir="ltr" inputMode="decimal"
                    value={split && !error ? split.lecturerPct : ""} onChange={(e) => setPct(e.target.value)}
                    className="w-full border-0 bg-transparent py-1 text-right text-[15px] font-semibold tabular-nums text-foreground focus:outline-none" />
                  <span className="text-[14px]" aria-hidden="true">%</span>
                </span>
              </label>
            )}
            <button type="button" onClick={() => { setEditing(false); setLecturerFee(""); }} className="flex items-center gap-1 pb-1.5 text-[12.5px] font-semibold text-muted-foreground hover:text-foreground">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> {hasPrice ? "חזרה למפתח הקבוע" : "ביטול"}
            </button>
          </div>
          {error
            ? <p className="mt-1.5 text-[12px] font-medium text-destructive">{error}</p>
            : <p className="mt-1.5 text-[12px] text-muted-foreground">השינוי חל רק על ההזדמנות הזו. המפתח הקבוע לא משתנה</p>}
        </div>
      )}

      {hasPrice && (
        <p className="mt-2.5 text-[12px] text-muted-foreground">
          {split?.custom
            ? <>לפי המפתח הקבוע היה: {fmtMoney(defaultLecturerFee(price, tiers))} למרצה ({tierText(split.tier, tiers)})</>
            : <>לפי המפתח הקבוע · {tierText(split?.tier, tiers)}</>}
        </p>
      )}
      {offeredFee != null && split && Number(offeredFee) !== split.lecturer && (
        <p className="mt-1 text-[12px] font-medium text-amber-700">בבקשת הזמינות הוצע למרצה {fmtMoney(offeredFee)}</p>
      )}

      <details className="mt-2 text-[12px] text-muted-foreground">
        <summary className="cursor-pointer select-none font-semibold">המפתח הקבוע</summary>
        <ul className="mt-1 space-y-0.5">
          {(tiers || []).map((t, i) => (
            <li key={i} className={cn(split?.tier === t && "font-semibold text-foreground")}>{tierText(t, tiers)}</li>
          ))}
          <li><a href="/settings" className="font-semibold text-primary hover:underline">שינוי המפתח לכל ההרצאות במסך ״הגדרות״</a></li>
        </ul>
      </details>
    </Box>
  );
}

function Box({ action, children }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[13px] font-bold text-foreground">חלוקת התשלום</p>
        {action}
      </div>
      {children}
    </div>
  );
}

function Share({ label, amount, pct, dot }) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground">
        <span className={cn("inline-block h-2 w-2 rounded-full", dot)} aria-hidden="true" /> {label}
      </p>
      <p className="text-[17px] font-bold tabular-nums text-foreground">
        {fmtMoney(amount)} <span className="text-[12.5px] font-semibold text-muted-foreground">({pct}%)</span>
      </p>
    </div>
  );
}
