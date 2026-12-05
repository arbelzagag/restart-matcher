import { useState } from "react";
import { Clock, ChevronDown, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

// שעות בחצאי שעה, מחולקות לחלקי היום — בחירה בלחיצה, כמו ביומן.
const slots = (from, to) => {
  const out = [];
  for (let m = from * 60; m <= to * 60; m += 30) out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${m % 60 ? "30" : "00"}`);
  return out;
};
const GROUPS = [
  { label: "בוקר", times: slots(7, 11.5) },
  { label: "צהריים", times: slots(12, 16.5) },
  { label: "ערב", times: slots(17, 22) },
];

export default function TimeSlotPicker({ id, value, onChange, invalid, className }) {
  const [open, setOpen] = useState(false);
  const pick = (t) => { onChange(t); setOpen(false); };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button id={id} type="button" aria-invalid={invalid || undefined} className={cn(className, "flex items-center gap-2 text-right")}>
          <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className={cn("flex-1", !value && "text-muted-foreground/60")}>{value || "בחירת שעה"}</span>
          {value ? (
            <span role="button" tabIndex={0} aria-label="ניקוי השעה" onClick={(e) => { e.stopPropagation(); onChange(""); }} onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); onChange(""); } }} className="rounded-full p-1 text-muted-foreground hover:bg-accent">
              <X className="h-3.5 w-3.5" />
            </span>
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" dir="rtl" className="w-[min(92vw,360px)] rounded-2xl p-4">
        <div className="max-h-[320px] space-y-4 overflow-y-auto">
          {GROUPS.map((g) => (
            <div key={g.label}>
              <p className="mb-2 text-[12px] font-bold text-muted-foreground">{g.label}</p>
              <div className="grid grid-cols-4 gap-1.5">
                {g.times.map((t) => (
                  <button key={t} type="button" onClick={() => pick(t)} dir="ltr"
                    className={cn("h-9 rounded-lg border text-[14px] font-semibold transition-colors", value === t ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-accent")}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}