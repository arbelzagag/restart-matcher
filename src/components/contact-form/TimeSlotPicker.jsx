import { useState } from "react";
import { Clock, ChevronDown, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import WheelColumn from "@/components/contact-form/WheelColumn";
import { LECTURE_HOURS } from "@/lib/schedule-rules";

// בחירת שעה בגלילה, כמו טיימר בטלפון — שעות ודקות בקפיצות של 5.
// רק שעות הרצאה: 08:00 עד 23:00. בשעה 23 אפשר רק 23:00.
const pad = (n) => String(n).padStart(2, "0");
const HOURS = LECTURE_HOURS;
const MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5));
const LAST_HOUR = HOURS[HOURS.length - 1];
const minutesFor = (h) => (h === LAST_HOUR ? ["00"] : MINUTES);

export default function TimeSlotPicker({ id, value, onChange, invalid, className, aria }) {
  const [open, setOpen] = useState(false);
  const [h, setH] = useState("09");
  const [m, setM] = useState("00");
  const onOpenChange = (o) => {
    if (o) {
      const [vh, vm] = (value || "09:00").split(":");
      const hour = HOURS.includes(vh) ? vh : "09";
      setH(hour);
      setM(minutesFor(hour).includes(vm) ? vm : "00");
    }
    setOpen(o);
  };
  const pickHour = (v) => { setH(v); if (!minutesFor(v).includes(m)) setM("00"); };
  const confirm = () => { onChange(`${h}:${minutesFor(h).includes(m) ? m : "00"}`); setOpen(false); };
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      {/* כפתור הניקוי מחוץ לכפתור הפתיחה — רכיב לחיץ בתוך כפתור אינו נגיש */}
      <div className="relative">
        <PopoverTrigger asChild>
          <button id={id} type="button" {...aria} aria-invalid={invalid || undefined} className={cn(className, "flex items-center gap-2 whitespace-nowrap text-right", value && "pl-11")}>
            <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className={cn("flex-1", !value && "text-muted-foreground/60")}>{value || "בחירת שעה"}</span>
            {!value && <ChevronDown className="h-4 w-4 text-muted-foreground" />}
          </button>
        </PopoverTrigger>
        {value && (
          <button type="button" aria-label="ניקוי השעה" onClick={() => onChange("")}
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-accent">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <PopoverContent align="start" dir="rtl" className="w-[240px] rounded-2xl p-4">
        <div dir="ltr" className="relative flex items-center justify-center gap-2">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-10 -translate-y-1/2 rounded-xl bg-accent" />
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-16 bg-gradient-to-b from-popover to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16 bg-gradient-to-t from-popover to-transparent" />
          <div className="relative"><WheelColumn items={HOURS} value={h} onChange={pickHour} label="שעה" /></div>
          <span className="relative text-[22px] font-bold text-foreground">:</span>
          <div className="relative"><WheelColumn key={h === LAST_HOUR ? "last" : "all"} items={minutesFor(h)} value={m} onChange={setM} label="דקות" /></div>
        </div>
        <button type="button" onClick={confirm} className="btn-primary mt-4 w-full">אישור</button>
      </PopoverContent>
    </Popover>
  );
}