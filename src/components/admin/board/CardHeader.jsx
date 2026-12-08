import { Clock } from "lucide-react";
import SignalText from "@/components/SignalText";
import { URGENT_DAYS } from "@/lib/board-cards";

// ראש הכרטיס: שם הלקוח בצבע הקבוצה, חיווי דחיפות עם הסיבה (urgent = טקסט הסיבה), ותאריך הקבלה בצד הנגדי.
export default function CardHeader({ title, nameTone, urgent, received }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`min-w-0 truncate text-[15px] font-semibold leading-tight ${nameTone}`}>{title}</span>
      {urgent && (
        <SignalText tone="urgent" icon={Clock} className="shrink-0" title={`מועד ההרצאה בעוד ${URGENT_DAYS} ימים או פחות, וטרם שובץ מרצה`}>
          דחוף · {urgent}
        </SignalText>
      )}
      {received && (
        <span className="ms-auto shrink-0 text-[12px] font-medium text-board-muted">
          {received.label} <span dir="ltr" className="tabular-nums">{received.value}</span>
        </span>
      )}
    </div>
  );
}