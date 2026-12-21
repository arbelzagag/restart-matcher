import { useRef } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { fieldByKey } from "@/lib/inquiry";
import { cn } from "@/lib/utils";
import FieldInput from "@/components/admin/inquiry/FieldInput";

// השלמת הפרטים לסגירת ההזמנה: המחיר שסוכם, ורק הפרטים שחסרים לפי הוולידציה הקיימת.
// מחיר הוא שדה חובה לשיבוץ, בלי עקיפה. החלופה היחידה — החלטה מפורשת ״ללא חיוב ללקוח״.
// ״ללא חיוב ללקוח״ = הלקוח לא משלם על ההרצאה. סימון מנקה את המחיר (ומשבית את השדה), וביטול הסימון מחזיר אותו.
// כשאי אפשר לערוך את הפנייה מהחלון — מחיר קיים לא נמחק, והסימון נשאר חסום.
// children: חלוקת התשלום, מתחת למחיר.
export default function AssignCompletion({ values, setValue, keys, noCharge, setNoCharge, volunteer, feeError, editable, children }) {
  const hasFee = String(values.fee ?? "").trim() !== "";
  const charged = noCharge && !hasFee;
  const lockedFee = hasFee && !editable;
  const savedFee = useRef("");
  const toggleFree = (on) => {
    if (on) {
      savedFee.current = values.fee;
      if (hasFee) setValue("fee", "");
      setNoCharge(true);
    } else {
      setNoCharge(false);
      if (savedFee.current) setValue("fee", savedFee.current);
    }
  };
  return (
    <section className="space-y-3 rounded-xl border border-border px-3.5 py-3">
      <h3 className="text-[13px] font-bold text-foreground">{keys.length ? "מחיר, תשלום ופרטים חסרים" : "מחיר ותשלום"}</h3>

      <div>
        <label htmlFor="assign-fee" className="text-[12px] font-semibold text-muted-foreground">
          המחיר שסוכם עם הלקוח <span className="text-destructive" aria-hidden="true">*</span>
          <span className="sr-only">(שדה חובה)</span>
        </label>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className={cn("flex w-44 items-center gap-1.5 border-b border-border focus-within:border-primary", feeError && "border-destructive")}>
            <span className="text-[15px] text-muted-foreground" aria-hidden="true">₪</span>
            <input
              id="assign-fee"
              type="number"
              min={0}
              dir="ltr"
              inputMode="decimal"
              value={values.fee}
              disabled={!editable || charged}
              onChange={(e) => setValue("fee", e.target.value)}
              placeholder="טרם נקבע"
              className="w-full border-0 bg-transparent py-1.5 text-right text-[15px] font-semibold tabular-nums text-foreground placeholder:font-normal placeholder:text-muted-foreground/60 focus:outline-none focus-visible:outline-none disabled:opacity-50"
            />
          </div>
          {volunteer && !hasFee ? (
            <span className="text-[13px] font-semibold text-muted-foreground">הרצאה בהתנדבות, ללא חיוב ללקוח</span>
          ) : (
            <label className={cn("flex items-center gap-2 text-[13.5px] font-semibold text-foreground", lockedFee ? "cursor-not-allowed opacity-50" : "cursor-pointer")}>
              <Checkbox checked={charged} disabled={lockedFee} onCheckedChange={(v) => toggleFree(v === true)} />
              ללא חיוב ללקוח
            </label>
          )}
        </div>
        {feeError && <p className="mt-1 text-[12px] font-medium text-destructive">{feeError}</p>}
        {!volunteer && !hasFee && !charged && (
          <p className="mt-2 rounded-lg bg-destructive/10 px-2.5 py-1.5 text-[12.5px] font-semibold text-destructive">
            בלי מחיר אי אפשר לשבץ את המרצה ולהתקדם לשלב הבא
          </p>
        )}
      </div>

      {children}

      {keys.map((k) => {
        const field = fieldByKey(k);
        return (
          <div key={k}>
            <span className="text-[12px] font-semibold text-muted-foreground">{field.label}</span>
            {editable ? (
              <FieldInput field={field} value={values[k]} onChange={(v) => setValue(k, v)} />
            ) : (
              <p className="text-[13px] text-muted-foreground">טרם הוזן · יש להשלים בעמוד הפנייה</p>
            )}
          </div>
        );
      })}

      {editable && <p className="text-[12px] text-muted-foreground">פרטים שהושלמו כאן נשמרים בפנייה עם אישור השיבוץ</p>}
    </section>
  );
}