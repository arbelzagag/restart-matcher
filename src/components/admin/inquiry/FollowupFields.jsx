import { Bell } from "lucide-react";

const INPUT = "h-9 rounded-lg border border-border bg-background/60 px-2.5 text-[13.5px] text-foreground focus:border-primary focus:outline-none focus-visible:outline-none";

// מעקב אופציונלי לתיעוד: תאריך, שעה ותיאור הפעולה הנדרשת.
export default function FollowupFields({ on, setOn, value, onChange, hideToggle = false }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  return (
    <div>
      {!hideToggle && <label className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-foreground">
        <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="h-3.5 w-3.5 accent-[hsl(var(--primary))]" />
        <Bell className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> קביעת מעקב
      </label>}
      {on && (
        <div className={hideToggle ? "space-y-2" : "mt-2 space-y-2"}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <input type="date" value={value.date} onChange={set("date")} aria-label="תאריך המעקב" className={INPUT} dir="ltr" />
            <input type="time" value={value.time} onChange={set("time")} aria-label="שעת המעקב" className={INPUT} dir="ltr" />
          </div>
          <input value={value.action} onChange={set("action")} maxLength={300} placeholder="מה צריך לעשות? למשל: לחזור ללקוח עם הצעת מחיר" className={`${INPUT} w-full`} />
        </div>
      )}
    </div>
  );
}