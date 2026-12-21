import { cn } from "@/lib/utils";
import FieldValue from "./FieldValue";

// פרטים שנקבעים בתיאום (ולא ״מוזנים״) — מסומנים ״טרם נקבע״.
const SCHEDULE = ["date", "time", "location", "format"];

// שדה בודד: תווית מעל הערך, ומצב הפרט במילים — ״טרם הוזן״ / ״טרם נקבע״ (ניטרלי), או ״לאימות״ לפרט מהטופס
// שהמנהל טרם שמר. אין אישור ידני לכל שדה: ערך שהמנהל שומר מאושר אוטומטית, ואימות פרטים מהטופס נעשה לכל הקבוצה.
// completed — הרצאה שהתקיימה: בלי חיווי חובה.
// star — כוכבית בלבד, בלי חיווי ״טרם הוזן״ (פתיחת פנייה ידנית: שדות החובה ליצירה).
// flagged — פרט שמעכב את הפעולה הבאה: מודגש באדום, כדי שלא יהיה צורך לחפש מה חסר.
export default function ChecklistRow({ field, value, has, confirmed, error, required, star, wide, readOnly, completed, flagged = false, children }) {
  const req = required && !completed;
  const showStar = star ?? req;
  const missing = req && !has;
  const toVerify = req && has && !confirmed;
  const flag = flagged && !completed;
  return (
    <div
      id={`field-${field.key}`}
      tabIndex={-1}
      data-flagged={flag ? "true" : undefined}
      className={cn(
        "min-w-0 scroll-mt-24 rounded-md focus:outline-none",
        flag && "-mx-2 bg-destructive/[0.06] px-2 py-1.5 ring-1 ring-inset ring-destructive/60",
        wide && "col-span-full"
      )}
    >
      <div className="mb-0.5 flex items-center gap-1.5">
        <span className={cn("text-[12px] font-semibold", flag ? "text-destructive" : "text-muted-foreground")}>{field.label}</span>
        {showStar && (
          <span aria-hidden="true" className="-ms-0.5 text-[13px] font-bold leading-none text-destructive/80">
            *
          </span>
        )}
        {missing && (
          <span
            className={cn(
              "shrink-0 rounded px-1.5 py-px text-[10.5px] font-bold leading-tight",
              flag ? "bg-destructive text-destructive-foreground" : "bg-muted text-muted-foreground"
            )}
          >
            {SCHEDULE.includes(field.key) ? "טרם נקבע" : "טרם הוזן"}
          </span>
        )}
        {toVerify && (
          <span
            className={cn(
              "shrink-0 rounded px-1.5 py-px text-[10.5px] font-bold leading-tight",
              flag ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
            )}
          >
            לאימות
          </span>
        )}
      </div>
      {readOnly ? <FieldValue field={field} value={value} /> : children}
      {error && <p className="mt-1 text-[12px] font-medium text-destructive">{error}</p>}
    </div>
  );
}