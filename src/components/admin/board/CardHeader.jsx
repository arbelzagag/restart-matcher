import { Clock } from "lucide-react";

// ראש הכרטיס: שם הלקוח בצבע הקבוצה, חיווי דחיפות עדין, ותאריך הקבלה בצד הנגדי.
export default function CardHeader({ title, nameTone, urgent, received }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`min-w-0 truncate text-[15.5px] font-semibold leading-tight ${nameTone}`}>{title}</span>
      {urgent && (
        <span className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-semibold text-amber-700">
          <Clock className="h-3 w-3" />
          דחוף
        </span>
      )}
      {received && (
        <span className="ms-auto shrink-0 text-[12px] font-medium text-board-muted">
          {received.label} <span dir="ltr" className="tabular-nums">{received.value}</span>
        </span>
      )}
    </div>
  );
}