import { cn } from "@/lib/utils";
import FieldValue from "./FieldValue";

// פרטים שנקבעים בתיאום (ולא ״מוזנים״) — מסומנים ״טרם נקבע״.
const SCHEDULE = ["date", "time", "location", "format"];

// שדה בודד: תווית מעל הערך, ומצב הפרט במילים — ״טרם הוזן״ / ״טרם נקבע״ (ניטרלי) או ״טרם אושר״.
// אף אחד מהם אינו חסימה בפני עצמו; מה שנדרש לפני פעולה מסוימת מוצג ליד הפעולה.
// completed — הרצאה שהתקיימה: בלי חיווי חובה ואישור.
export default function ChecklistRow({ field, value, has, confirmed, onToggle, error, required, wide, readOnly, completed, children }) {
  const req = required && !completed;
  const missing = req && !has;
  return (
    <div id={`field-${field.key}`} tabIndex={-1} className={cn("min-w-0 scroll-mt-24 rounded-md focus:outline-none", wide && "col-span-full")}>
      <div className="mb-0.5 flex items-center gap-1.5">
        <span className="text-[12px] font-semibold text-muted-foreground">{field.label}</span>
        {req && (
          <span aria-hidden="true" className="-ms-0.5 text-[13px] font-bold leading-none text-destructive/80">
            *
          </span>
        )}
        {missing && (
          <span className="shrink-0 rounded bg-muted px-1.5 py-px text-[10.5px] font-bold leading-tight text-muted-foreground">
            {SCHEDULE.includes(field.key) ? "טרם נקבע" : "טרם הוזן"}
          </span>
        )}
        {!missing && has && !confirmed && req && (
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