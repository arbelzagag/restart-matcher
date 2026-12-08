import { CalendarDays, Clock, MapPin, Monitor } from "lucide-react";

const dateText = (d) => d.split("-").reverse().join("/");
const weekday = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("he-IL", { weekday: "long", timeZone: "UTC" });

// המועד המבוקש בראש מרכז המרצים — כל בקשות הזמינות מתייחסות אליו. תצוגה בלבד, בלי בחירת מועדים נוספים.
export default function RequestedSlot({ details = {} }) {
  const { date, time, format, location } = details;
  const virtual = format === "virtual";
  const place = virtual ? "הרצאה וירטואלית" : location;
  const PlaceIcon = virtual ? Monitor : MapPin;

  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 rounded-lg bg-board-match-soft/60 px-3 py-2 text-[13px]">
      <span className="inline-flex shrink-0 items-center gap-1.5 font-bold text-board-match">
        <CalendarDays className="h-4 w-4" aria-hidden="true" /> המועד המבוקש
      </span>
      {date ? (
        <span className="font-semibold text-foreground">
          {weekday(date)} · <span className="tabular-nums">{dateText(date)}</span>
        </span>
      ) : (
        <span className="text-muted-foreground">תאריך טרם נקבע</span>
      )}
      <span className="inline-flex items-center gap-1 text-foreground">
        <Clock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        {time ? <span className="font-semibold tabular-nums">{time}</span> : <span className="text-muted-foreground">שעה טרם נקבעה</span>}
      </span>
      {place && (
        <span className="inline-flex min-w-0 items-center gap-1 text-foreground">
          <PlaceIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="truncate">{place}</span>
        </span>
      )}
      <span className="ms-auto text-[12px] text-muted-foreground">כל בקשות הזמינות נשלחות למועד זה</span>
    </div>
  );
}