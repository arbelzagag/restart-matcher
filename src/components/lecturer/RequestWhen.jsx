import { CalendarDays, Clock, MapPin } from "lucide-react";
import { formatDateLong } from "@/lib/lecturer-format";

// פרטי הזימון בשורה אחת: יום ותאריך · שעה · מיקום.
// openDate — בקשה עם מועד פתוח: שורת מועד אחת במקום תאריך ושעה.
export default function RequestWhen({ date, time, location, openDate = false, className = "" }) {
  const items = [
    ...(openDate
      ? [[CalendarDays, "מועד פתוח, ייקבע בהמשך"]]
      : [[CalendarDays, date ? formatDateLong(date) : "תאריך יימסר בהמשך"], [Clock, time || "שעה תימסר בהמשך"]]),
    [MapPin, location || "מיקום יימסר בהמשך"],
  ];
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#5d7378] ${className}`}>
      {items.map(([Icon, text]) => (
        <span key={text} className="inline-flex items-center gap-1.5">
          <Icon className="h-3.5 w-3.5 text-[#00808f]" /> {text}
        </span>
      ))}
    </div>
  );
}