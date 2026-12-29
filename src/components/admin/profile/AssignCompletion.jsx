import { Checkbox } from "@/components/ui/checkbox";
import { fieldByKey } from "@/lib/inquiry";
import { cn } from "@/lib/utils";

const INPUT = "rounded-[10px] border border-[#8b9b9f] bg-card px-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:bg-muted disabled:opacity-60";
const ROW = "flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5";
const LABEL = "text-[14px] font-semibold text-foreground";

// ״מה נשאר״: רק פרטים שחסרים לפי הוולידציה הקיימת. המחיר מוצג כשעוד לא נקבע, או כשביקשו לשנות אותו (showFee).
// מחיר וסימון ״ללא חיוב״ אינם דרים יחד — הסימון אפשרי תמיד ומרוקן את שדה המחיר (ביטול הסימון מחזיר אותו).
// children: חלוקת התשלום, מתחת למחיר.
export default function AssignCompletion({ values, setValue, keys, showFee, noCharge, setNoCharge, feeError, editable, children }) {
  return (
    <>
      {showFee && (
        <div>
          <div className={ROW}>
            <label htmlFor="assign-fee" className={LABEL}>המחיר ללקוח</label>
            <div className="flex items-center gap-4">
              <span className="relative">
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[15px] text-muted-foreground" aria-hidden="true">₪</span>
                <input
                  id="assign-fee"
                  type="number"
                  min={0}
                  dir="ltr"
                  inputMode="decimal"
                  value={values.fee}
                  disabled={!editable || noCharge}
                  onChange={(e) => setValue("fee", e.target.value)}
                  aria-invalid={!!feeError || undefined}
                  className={cn(INPUT, "h-10 w-32 pr-8 text-right tabular-nums", feeError && "border-destructive")}
                />
              </span>
              <label className="flex cursor-pointer items-center gap-2 text-[14px] font-semibold text-foreground">
                <Checkbox checked={noCharge} onCheckedChange={(v) => setNoCharge(v === true)} />
                ללא חיוב
              </label>
            </div>
          </div>
          {feeError && <p className="mt-1 text-[12.5px] font-medium text-destructive">{feeError}</p>}
        </div>
      )}

      {children}

      {keys.map((k) => {
        const field = fieldByKey(k);
        const id = `assign-${k}`;
        if (!editable) {
          return (
            <div key={k} className={ROW}>
              <span className={LABEL}>{field.label}</span>
              <span className="text-[13px] text-muted-foreground">להשלים בעמוד הפנייה</span>
            </div>
          );
        }
        const long = field.type === "textarea";
        const props = { id, value: values[k], onChange: (e) => setValue(k, e.target.value), placeholder: field.placeholder };
        return (
          <div key={k} className={long ? "space-y-1.5" : ROW}>
            <label htmlFor={id} className={cn(LABEL, long && "block")}>{field.label}</label>
            {long
              ? <textarea {...props} rows={2} className={cn(INPUT, "block w-full resize-none py-2 leading-relaxed")} />
              : <input {...props} className={cn(INPUT, "h-10 w-40")} />}
          </div>
        );
      })}
    </>
  );
}