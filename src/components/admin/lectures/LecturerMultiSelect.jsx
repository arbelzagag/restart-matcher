import { useMemo, useState } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { Check, ChevronDown, Search, Users, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";

// סינון לפי מרצה — בחירה של מרצה אחד או יותר מתוך רשימת כל המרצים, עם חיפוש.
// משותף ליומן ולארכיון. מקלדת: חיצים למעבר, Enter לסימון / ביטול סימון, Esc לסגירה (cmdk + Popover).
// הבחירה אינה מצב של המרצה — רק סינון תצוגה, ונשמרת עם שאר מצב המסך (lectures-prefs).
// disabled — הסינון לא חל בתצוגה הנוכחית (ארכיון ״לפני שיבוץ״); הבחירה נשמרת וחוזרת לפעול ביציאה מהתצוגה.
// describedBy — מזהה ההסבר שליד הכפתור (לקורא מסך).
export default function LecturerMultiSelect({ lecturers, value, onChange, disabled = false, describedBy }) {
  const [open, setOpen] = useState(false);
  const sorted = useMemo(() => [...lecturers].sort((a, b) => String(a.name).localeCompare(String(b.name), "he")), [lecturers]);
  const selected = new Set(value);
  const nameOf = new Map(lecturers.map((l) => [l.id, l.name]));
  const toggle = (id) => onChange(selected.has(id) ? value.filter((v) => v !== id) : [...value, id]);

  const first = nameOf.get(value[0]);
  const summary = !value.length ? "כל המרצים" : value.length === 1 ? first || "מרצה אחד" : `${first || "מרצה"} ועוד ${value.length - 1}`;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`סינון לפי מרצה: ${summary}`}
          disabled={disabled}
          aria-describedby={describedBy}
          className={cn(
            "inline-flex h-9 max-w-[240px] items-center gap-2 rounded-lg border bg-card px-3 text-[13px] font-semibold transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
            "disabled:cursor-not-allowed disabled:border-border disabled:bg-secondary/60 disabled:text-muted-foreground disabled:hover:bg-secondary/60",
            value.length ? "border-primary text-primary" : "border-border text-foreground"
          )}
        >
          <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 truncate">{summary}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" dir="rtl" className="w-72 p-0">
        <Command dir="rtl">
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <CommandPrimitive.Input
              placeholder="חיפוש מרצה"
              aria-label="חיפוש מרצה"
              className="h-10 w-full bg-transparent text-[13.5px] outline-none placeholder:text-muted-foreground"
            />
          </div>
          <CommandList className="max-h-[280px] p-1">
            <CommandEmpty className="py-5 text-center text-[13px] text-muted-foreground">לא נמצא מרצה בשם הזה</CommandEmpty>
            {sorted.map((l) => {
              const on = selected.has(l.id);
              return (
                <CommandItem
                  key={l.id}
                  value={`${l.name} ${l.id}`}
                  onSelect={() => toggle(l.id)}
                  className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-2 text-[13.5px]"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                      on ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/50"
                    )}
                  >
                    {on && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{l.name}</span>
                  {l.stageKey === "inactive" && <span className="shrink-0 text-[11.5px] text-muted-foreground">לא פעיל</span>}
                  {on && <span className="sr-only">(נבחר)</span>}
                </CommandItem>
              );
            })}
          </CommandList>
          <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2 text-[12.5px]">
            <span className="text-muted-foreground">{value.length ? `${value.length} נבחרו` : "לא נבחרו מרצים — מוצגים כולם"}</span>
            {value.length > 0 && (
              <button type="button" onClick={() => onChange([])} className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold text-primary hover:bg-accent">
                <X className="h-3.5 w-3.5" aria-hidden="true" /> ניקוי בחירה
              </button>
            )}
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
