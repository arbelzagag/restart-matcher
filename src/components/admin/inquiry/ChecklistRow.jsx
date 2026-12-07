import { cn } from "@/lib/utils";
import FieldValue from "./FieldValue";

// שדה בודד: תווית (עם כוכבית אדומה לשדה חובה) מעל הערך.
// חיווי יחיד — נקודה אדומה קטנה, ורק בשדה חובה שחסר. שדה שמולא וטרם אושר מסומן ב״טרם אושר״ (לחיץ לאישור).
export default function ChecklistRow({ field, value, has, confirmed, onToggle, error, required, wide, readOnly, children }) {
  const missing = required && !has;
  return (
    <div id={`field-${field.key}`} className={cn("min-w-0 scroll-mt-24", wide && "sm:col-span-2")}>
      <div className="mb-0.5 flex items-center gap-1.5">
        <span className="text-[12px] font-semibold text-muted-foreground">{field.label}</span>
        {required && (
          <span aria-hidden="true" className="-ms-0.5 text-[13px] font-bold leading-none text-destructive/80">
            *
          </span>
        )}
        {missing && (
          <span title="חסר מידע" aria-label="חסר מידע" className="h-1.5 w-1.5 shrink-0 rounded-full bg-destructive" />
        )}
        {!missing && has && !confirmed && required && (
          <button
            type="button"
            onClick={onToggle}
            aria-pressed={false}
            aria-label={`${field.label}: סימון כמאושר`}
            className="text-[11px] font-bold text-board-match underline-offset-2 transition-colors hover:underline"
          >
            טרם אושר
          </button>
        )}
      </div>
      {readOnly ? <FieldValue field={field} value={value} /> : children}
      {error && <p className="mt-1 text-[12px] font-medium text-destructive">{error}</p>}
    </div>
  );
}