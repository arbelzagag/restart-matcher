import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { hasPriceDecision } from "@/lib/assign-gate";

// ממתינה לשיבוץ: לפחות מרצה אחד אישר זמינות. מסביר שאין חובה לשבץ מיד, ומראה כמה עוד לא השיבו.
export default function ReadyToAssignNote({ live, opportunity }) {
  const approved = live.filter((r) => r.status === "approved").length;
  const pending = live.filter((r) => r.status === "pending").length;
  if (!approved) return null;
  const priced = !opportunity || hasPriceDecision(opportunity);
  return (
    <div className="space-y-1.5">
    <div role="status" className="flex flex-wrap items-start gap-x-4 gap-y-1.5 rounded-lg border border-signal-ok/25 bg-signal-ok-soft px-3.5 py-2.5">
      <p className="flex min-w-0 flex-1 items-start gap-2 text-[13.5px] text-foreground">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-signal-ok" aria-hidden="true" />
        <span>
          <span className="font-bold">{approved === 1 ? "מרצה אחד אישר זמינות" : `${approved} מרצים אישרו זמינות`}</span>
          {" · "}אפשר לשבץ עכשיו, או להמתין לתשובות נוספות. הפנייה נשארת בממתינה לשיבוץ עד ההחלטה.
        </span>
      </p>
      {pending > 0 && (
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {pending === 1 ? "מרצה אחד עוד לא השיב" : `${pending} מרצים עוד לא השיבו`}
        </span>
      )}
    </div>
    {!priced && (
      <p role="alert" className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3.5 py-2 text-[13px] font-semibold text-destructive">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        עוד לא סוכם מחיר. בלי מחיר (או ״ללא חיוב ללקוח״) אי אפשר לשבץ מרצה ולהתקדם לשלב הבא. המחיר נמצא ב״מחיר ותנאי ההזמנה״
      </p>
    )}
    </div>
  );
}
