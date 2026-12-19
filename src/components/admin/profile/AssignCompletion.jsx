import { Checkbox } from "@/components/ui/checkbox";
import { fieldByKey } from "@/lib/inquiry";
import { cn } from "@/lib/utils";
import FieldInput from "@/components/admin/inquiry/FieldInput";

// השלמת הפרטים לסגירת ההזמנה: המחיר שסוכם, ורק הפרטים שחסרים לפי הוולידציה הקיימת.
// מחיר הוא שדה חובה. שתי חלופות מפורשות בלבד: ״ללא חיוב ללקוח״, או עקיפה של ניר — ״המחיר יושלם בהמשך״.
// מחיר שהוזן משבית את שתי החלופות, וכל חלופה משביתה את שדה המחיר ואת החלופה האחרת.
export default function AssignCompletion({ values, setValue, keys, noCharge, setNoCharge, priceLater, setPriceLater, volunteer, feeError, editable }) {
  const hasFee = String(values.fee ?? "").trim() !== "";
  const charged = noCharge && !hasFee;
  const later = !!priceLater && !hasFee && !charged;
  return (
    <section className="space-y-3 rounded-xl border border-border px-3.5 py-3">
      <h3 className="text-[13px] font-bold text-foreground">פרטים לסגירת ההזמנה</h3>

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
              disabled={!editable || charged || later}
              onChange={(e) => setValue("fee", e.target.value)}
              placeholder="טרם נקבע"
              className="w-full border-0 bg-transparent py-1.5 text-right text-[15px] font-semibold tabular-nums text-foreground placeholder:font-normal placeholder:text-muted-foreground/60 focus:outline-none focus-visible:outline-none disabled:opacity-50"
            />
          </div>
          {volunteer && !hasFee ? (
            <span className="text-[13px] font-semibold text-muted-foreground">הרצאה בהתנדבות, ללא חיוב ללקוח</span>
          ) : (
            <label className={cn("flex items-center gap-2 text-[13.5px] font-semibold text-foreground", hasFee || later ? "cursor-not-allowed opacity-50" : "cursor-pointer")}>
              <Checkbox checked={charged} disabled={hasFee || later} onCheckedChange={(v) => setNoCharge(v === true)} />
              ללא חיוב ללקוח
            </label>
          )}
        </div>
        {feeError && <p className="mt-1 text-[12px] font-medium text-destructive">{feeError}</p>}
        {!volunteer && setPriceLater && (
          <label
            className={cn(
              "mt-2.5 flex items-start gap-2 rounded-lg border border-dashed px-2.5 py-2 text-[13px]",
              later ? "border-amber-400 bg-amber-50 text-amber-900" : "border-border text-muted-foreground",
              hasFee || charged ? "cursor-not-allowed opacity-50" : "cursor-pointer"
            )}
          >
            <Checkbox className="mt-0.5" checked={later} disabled={hasFee || charged} onCheckedChange={(v) => setPriceLater(v === true)} />
            <span>
              <span className="font-semibold text-foreground">לשבץ בלי מחיר, אשלים אותו בהמשך</span>
              <span className="block text-[12px]">עקיפה באישורך בלבד. ההרצאה תסומן ״חסר מחיר״ בלוח ובתיק הפנייה עד שיוזן מחיר</span>
            </span>
          </label>
        )}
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

      {editable && <p className="text-[12px] text-muted-foreground">פרטים שהושלמו כאן נשמרים בפנייה עם אישור השיבוץ</p>}
    </section>
  );
}