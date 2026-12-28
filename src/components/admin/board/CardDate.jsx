import { AlertTriangle, Clock } from "lucide-react";
import { ageText, URGENT_DAYS } from "@/lib/board-cards";
import { daysUntil } from "@/lib/next-action";
import { createdDayIL, fmtDay } from "@/lib/board-overview";

const BASE = "inline-flex shrink-0 items-center gap-1 text-[13px] font-medium leading-tight tabular-nums";

// המועד בצד הכרטיס, בשורה אחת. שני סוגי זמן שנראים אחרת: מתי הפנייה התקבלה — ״לפני 4 ימים״ באפור; מועד ההרצאה — תאריך מלא, כהה.
// הרצאה מתוכננת — היום / מחר והשעה; השאר — התאריך. הפנייה יכולה להיכנס בלי מועד, ואז ״טרם נקבע״.
// late — המועד עבר: אדום עם משולש. urgent — המועד קרוב ועוד אין מרצה: שעון קטן, והסיבה בריחוף ולקורא מסך.
export default function CardDate({ o, late, urgent }) {
  if (!o.date) return <span className={`${BASE} text-board-muted`}>טרם נקבע</span>;
  const d = daysUntil(o.date);
  const planned = o.status === "אושרה";
  const day = planned && d === 0 ? "היום" : planned && d === 1 ? "מחר" : <bdi dir="ltr">{fmtDay(o.date)}</bdi>;
  return (
    <span className={`${BASE} ${late ? "text-signal-risk" : "text-board-ink"}`} title={late ? "המועד עבר" : planned ? `מועד ההרצאה ${fmtDay(o.date)}` : o.time ? `מועד מבוקש, בשעה ${o.time}` : undefined}>
      {late && <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} role="img" aria-label="המועד עבר" />}
      {urgent && <Urgent text={urgent} />}
      <span className="flex flex-col items-end gap-0.5">
        {day}
        {planned && o.time && <bdi dir="ltr" className="text-[12.5px] font-normal text-board-muted">{o.time}</bdi>}
      </span>
    </span>
  );
}

// פנייה חדשה: מתי התקבלה, בעמודה האמצעית. untouched — עוד לא טופלה מאז, ועבר הזמן הסביר: מודגש.
export function ReceivedAge({ o, untouched }) {
  const age = ageText(o.createdDate);
  if (!age) return null;
  return (
    <span className="board-side-text text-[13px] leading-tight" title={`התקבלה ב־${fmtDay(createdDayIL(o.createdDate))}${untouched ? ", ועוד לא טופלה" : ""}`}>
      <span className="board-col-label text-[12px] text-board-muted">התקבלה</span>
      <span className={untouched ? "font-semibold text-board-ink" : "text-board-muted"}>{age}</span>
    </span>
  );
}

function Urgent({ text }) {
  return (
    <span title={`דחוף · ${text}. מועד ההרצאה בעוד ${URGENT_DAYS} ימים או פחות, ועוד לא שובץ מרצה`} className="inline-flex">
      <Clock className="h-3.5 w-3.5 shrink-0 text-board-muted" strokeWidth={2.4} role="img" aria-label={`דחוף, ${text}`} />
    </span>
  );
}
