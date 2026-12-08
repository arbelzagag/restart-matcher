import { cn } from "@/lib/utils";
import FieldValue from "./FieldValue";

// פרטים שנקבעים בתיאום (ולא ״מוזנים״) — מסומנים ״טרם נקבע״.
const SCHEDULE = ["date", "time", "location", "format"];

// שדה בודד: תווית מעל הערך, ומצב הפרט במילים — ״טרם הוזן״ / ״טרם נקבע״ (ניטרלי), או ״לאימות״ לפרט מהטופס
// שהמנהל טרם שמר. אין אישור ידני לכל שדה: ערך שהמנהל שומר מאושר אוטומטית, ואימות פרטים מהטופס נעשה לכל הקבוצה.
// completed — הרצאה שהתקיימה: בלי חיווי חובה.
export default function ChecklistRow({ field, value, has, confirmed, error, required, wide, readOnly, completed, children }) {
  const req = required && !completed;
  const missing = req && !has;
  const toVerify = req && has && !confirmed;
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
        {toVerify && (
          <span className="shrink-0 rounded bg-board-match-soft px-1.5 py-px text-[10.5px] font-bold leading-tight text-board-match">
            לאימות
          </span>
        )}
      </div>
      {readOnly ? <FieldValue field={field} value={value} /> : children}
      {error && <p className="mt-1 text-[12px] font-medium text-destructive">{error}</p>}
    </div>
  );
}