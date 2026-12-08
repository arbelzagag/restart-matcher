import { CircleCheck, CircleDashed } from "lucide-react";
import TreatmentTimeline from "./TreatmentTimeline";

// קשר עם הלקוח: המצב הנוכחי (פעם אחת), מועד הפעילות האחרונה, היסטוריית הטיפול וסיכום השיחה הקיים.
// הכל מנתונים שכבר נשמרים בפנייה — בלי מצבים או אירועים חדשים.
export default function CustomerTreatment({ callCompletedAt, events = [], children }) {
  const latest = events[0];
  return (
    <div className="space-y-3">
      {latest && (
        <div className="flex items-start gap-2.5 rounded-lg bg-muted/50 px-3 py-2">
          {callCompletedAt ? (
            <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-board-ops" aria-hidden="true" />
          ) : (
            <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <p className="text-[14px] font-bold leading-snug text-foreground">
              {callCompletedAt ? "השיחה עם הלקוח התקיימה" : "טרם סומנה שיחה עם הלקוח"}
            </p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              פעילות אחרונה · <span dir="ltr" className="tabular-nums">{latest.when}</span>
            </p>
          </div>
        </div>
      )}

      {events.length > 0 && (
        <div>
          <p className="mb-1.5 text-[12px] font-semibold text-muted-foreground">היסטוריית טיפול</p>
          <TreatmentTimeline events={events} />
        </div>
      )}

      <div className={events.length ? "border-t border-border/60 pt-2.5" : undefined}>{children}</div>
    </div>
  );
}