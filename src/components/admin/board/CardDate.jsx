import { Clock } from "lucide-react";
import SignalText from "@/components/SignalText";
import { URGENT_DAYS } from "@/lib/board-cards";

const NONE = "טרם נקבע";

// הצד השמאלי של הכרטיס: תאריך הקבלה (בפנייה חדשה), המועד — תווית, תאריך ומתחתיו השעה — וסיבת הדחיפות.
// children — תוכן מתחת למועד, בתחתית הכרטיס (תמונת המרצה המשובץ במתוכננת).
// quiet — הכרטיס כבר בקבוצת ״דחופות״: רק הסיבה, בלי תווית ״דחוף״ אדומה נוספת.
export default function CardDate({ date, received, urgent, quiet, children }) {
  return (
    <div className="flex shrink-0 flex-col items-end self-stretch text-end">
      {received && (
        <span className="mb-0.5 text-[11.5px] font-medium leading-snug text-board-muted">
          {received.label} <span dir="ltr" className="tabular-nums">{received.value}</span>
        </span>
      )}
      {date && (
        <>
          <span className="text-[11.5px] font-medium leading-snug text-board-muted">{date.label}</span>
          {date.value === NONE ? (
            <span className="text-[13px] font-semibold leading-snug text-board-muted">{NONE}</span>
          ) : (
            <span dir="ltr" className="text-[15px] font-bold leading-tight tabular-nums text-board-ink">{date.value}</span>
          )}
          {date.time && <span dir="ltr" className="text-[12.5px] font-semibold leading-snug tabular-nums text-board-muted">{date.time}</span>}
        </>
      )}
      {urgent && (quiet ? (
        <span className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-semibold leading-snug text-board-ink">
          <Clock className="h-3 w-3 shrink-0 text-signal-urgent" strokeWidth={2.4} aria-hidden="true" />
          {urgent}
        </span>
      ) : (
        <SignalText tone="urgent" icon={Clock} className="mt-0.5" title={`מועד ההרצאה בעוד ${URGENT_DAYS} ימים או פחות, וטרם שובץ מרצה`}>
          דחוף · {urgent}
        </SignalText>
      ))}
      {children && <div className="mt-auto pt-1.5">{children}</div>}
    </div>
  );
}