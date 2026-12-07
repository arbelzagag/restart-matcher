import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import FieldValue from "./FieldValue";

// שדה בודד: תווית (עם כוכבית אדומה לשדה חובה) מעל הערך, ומצב האישור כחיווי מפורש.
// נדרש להשלמה (אדום) · טרם אושר (ענבר) · אושר (וי ירוק). הסימון עצמו הוא אותה פעולה בדיוק.
export default function ChecklistRow({ field, value, has, confirmed, onToggle, error, fixed, required, wide, readOnly, children }) {
  const state = confirmed && has ? "ok" : has ? "review" : "empty";
  const showState = required && (!readOnly || state !== "ok");
  return (
    <div id={`field-${field.key}`} className={cn("min-w-0 scroll-mt-24", wide && "sm:col-span-2")}>
      <div className="mb-0.5 flex items-center gap-1.5">
        <span className="text-[12px] font-semibold text-muted-foreground">{field.label}</span>
        {required && (
          <span aria-hidden="true" className="-ms-0.5 text-[13px] font-bold leading-none text-destructive/80">
            *
          </span>
        )}
        {showState && state === "empty" && (
          <span className="text-[11px] font-semibold text-destructive/80">נדרש להשלמה</span>
        )}
        {showState && state === "review" && (
          <button
            type="button"
            onClick={onToggle}
            aria-pressed={false}
            aria-label={`${field.label}: סימון כמאושר`}
            className="inline-flex items-center rounded-full border border-board-match/30 bg-board-match-soft px-1.5 py-px text-[11px] font-bold text-board-match transition-colors"
          >
            טרם אושר
          </button>
        )}
        {state === "ok" && (
          <button
            type="button"
            onClick={onToggle}
            aria-pressed
            title="אושר — לחיצה מחזירה לבירור"
            aria-label={`${field.label}: אושר, סימון כלא מאושר`}
            className="grid h-4 w-4 place-items-center rounded-full bg-[hsl(144_45%_91%)] text-[hsl(144_56%_28%)] transition-colors hover:bg-[hsl(144_45%_84%)]"
          >
            <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
          </button>
        )}
        {!required && fixed && state === "empty" && (
          <span className="rounded-full border border-dashed border-border px-1.5 py-px text-[11px] font-bold text-muted-foreground">
            חסר
          </span>
        )}
      </div>
      {readOnly ? <FieldValue field={field} value={value} /> : children}
      {error && <p className="mt-1 text-[12px] font-medium text-destructive">{error}</p>}
    </div>
  );
}