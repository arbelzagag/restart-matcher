import { useState } from "react";
import { Bell, ChevronLeft, X } from "lucide-react";
import { he } from "date-fns/locale";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { nowIL } from "@/lib/il-time";
import { cn } from "@/lib/utils";

// תאריך בשעון ישראל: היום + n ימים (YYYY-MM-DD).
export const inDays = (n) => {
  const d = new Date(`${nowIL().slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const DAYS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
const dayName = (ymd) => DAYS[new Date(`${ymd}T12:00:00Z`).getUTCDay()];
const dayText = (ymd) => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}`;
const ymdOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const QUICK = [
  { key: "1", label: "מחר", days: 1 },
  { key: "3", label: "עוד 3 ימים", days: 3 },
  { key: "7", label: "שבוע הבא", days: 7 },
];

// value: { choice: "none" | "1" | "3" | "7" | "pick", date, time } → המועד בפועל, או null.
export const followupDate = (v) => {
  const q = QUICK.find((x) => x.key === v.choice);
  if (q) return { date: inDays(q.days), time: "09:00" };
  if (v.choice === "pick" && v.date && v.time) return { date: v.date, time: v.time };
  return null;
};

// תזכורת: פעמון קטן. בלחיצה — תפריט קצר (מחר · עוד 3 ימים · שבוע הבא · בחירת תאריך ושעה),
// ובחירת תאריך פותחת שלב שני עם לוח שנה ושעה. אחרי בחירה הפעמון הופך לתגית עם איקס לביטול.
// trigger — כפתור אחר לפתיחת התפריט (הפעמון שבמעבר עכבר על תיעוד). בלי — פעמון ענבר עם ״תזכורת״.
// compact — פעמון עגול בלי מילים (תיבת הכתיבה); אחרי בחירה — אותה תגית עם המועד.
export default function ReminderButton({ value, onChange, trigger, compact = false }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState("menu");
  const [day, setDay] = useState(null);
  const [time, setTime] = useState("09:00");
  const when = followupDate(value);

  const choose = (v) => { onChange(v); setOpen(false); };
  const openChange = (o) => { setOpen(o); if (o) { setStep("menu"); setDay(value.date ? new Date(`${value.date}T12:00:00`) : null); setTime(value.time || "09:00"); } };

  return (
    <Popover open={open} onOpenChange={openChange}>
      {trigger ? (
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      ) : when ? (
        <span className="inline-flex h-7 items-center gap-1 rounded-full border border-primary/40 bg-accent ps-2.5 pe-1 text-[12px] font-medium text-primary">
          <PopoverTrigger asChild>
            <button type="button" className="inline-flex items-center gap-1">
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{QUICK.find((q) => q.key === value.choice)?.label || "תזכורת"}</span>
              <span dir="ltr" className="tabular-nums">{dayText(when.date)} · {when.time}</span>
            </button>
          </PopoverTrigger>
          <button type="button" onClick={() => onChange({ ...value, choice: "none" })} aria-label="ביטול התזכורת" className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-primary/10">
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </span>
      ) : (
        <PopoverTrigger asChild>
          <button type="button" className={cn("inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-full border border-primary/30 bg-primary/10 text-[12px] font-medium text-primary transition-colors hover:bg-primary/15", compact ? "w-7" : "px-2.5")} aria-label="הוספת תזכורת" title="תזכורת">
            <Bell className="h-[15px] w-[15px]" aria-hidden="true" />{!compact && " תזכורת"}
          </button>
        </PopoverTrigger>
      )}
      <PopoverContent align="start" dir="rtl" className="w-auto min-w-[230px] p-1.5">
        {step === "menu" ? (
          <div className="flex flex-col" role="menu">
            <p className="px-2 pb-1 pt-0.5 text-[11.5px] font-medium text-muted-foreground">להזכיר לי</p>
            {QUICK.map((q) => {
              const d = inDays(q.days);
              return (
                <button key={q.key} type="button" role="menuitem" onClick={() => choose({ ...value, choice: q.key })}
                  className={cn("flex items-center justify-between gap-6 rounded-md px-2 py-1.5 text-[13px] hover:bg-accent", value.choice === q.key && "text-primary")}>
                  <span className="font-medium">{q.label}</span>
                  <span className="text-[12px] text-muted-foreground">{dayName(d)} <span dir="ltr" className="tabular-nums">{dayText(d)} · 09:00</span></span>
                </button>
              );
            })}
            <div className="my-1 h-px bg-border" />
            <button type="button" role="menuitem" onClick={() => setStep("pick")} className="flex items-center justify-between rounded-md px-2 py-1.5 text-[13px] font-medium hover:bg-accent">
              בחירת תאריך ושעה <ChevronLeft className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div>
            <Calendar mode="single" locale={he} dir="rtl" selected={day || undefined} onSelect={(d) => setDay(d || null)}
              disabled={{ before: new Date(`${inDays(0)}T00:00:00`) }} initialFocus />
            <div className="flex items-center justify-between gap-2 border-t border-border px-2 pt-2">
              <label className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                שעה
                <input type="time" value={time} onChange={(e) => setTime(e.target.value)} dir="ltr"
                  className="h-8 rounded-md border border-border bg-background/60 px-2 text-[13px] text-foreground focus:border-primary focus:outline-none" />
              </label>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setStep("menu")} className="btn-ghost !h-8 !px-2.5 !text-[12.5px]">חזרה</button>
                <button type="button" disabled={!day || !time} onClick={() => choose({ choice: "pick", date: ymdOf(day), time })} className="btn-primary !h-8 !px-3 !text-[12.5px]">קביעה</button>
              </div>
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
