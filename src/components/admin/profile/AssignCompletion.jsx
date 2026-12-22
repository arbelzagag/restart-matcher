import { Checkbox } from "@/components/ui/checkbox";
import { fieldByKey } from "@/lib/inquiry";
import { cn } from "@/lib/utils";
import FieldInput from "@/components/admin/inquiry/FieldInput";

// השלמת הפרטים לסגירת ההזמנה: המחיר שסוכם, ורק הפרטים שחסרים לפי הוולידציה הקיימת.
// מחיר וסימון ״ללא חיוב״ אינם דרים יחד — הסימון אפשרי תמיד ומרוקן את שדה המחיר (ביטול הסימון מחזיר אותו).
export default function AssignCompletion({ values, setValue, keys, noCharge, setNoCharge, volunteer, feeError, editable }) {
  const hasFee = String(values.fee ?? "").trim() !== "";
  const charged = noCharge;
  return (
    <section aria-label="פרטים לסגירת ההזמנה" className="space-y-3 border-t border-border pt-3">

      <div>
        <label htmlFor="assign-fee" className="text-[12px] font-semibold text-muted-foreground">המחיר ללקוח</label>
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
            <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-semibold text-foreground">
              <Checkbox checked={charged} onCheckedChange={(v) => setNoCharge(v === true)} />
              ללא חיוב ללקוח
            </label>
          )}
        </div>
        {feeError && <p className="mt-1 text-[12px] font-medium text-destructive">{feeError}</p>}
      </div>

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

    </section>
  );
}