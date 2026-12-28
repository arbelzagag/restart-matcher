import { MoreVertical, UserCheck } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MEASUREMENT_MONTHS } from "@/lib/lecturer-ranking";
import { cn } from "@/lib/utils";
import LecturerThumb from "./LecturerThumb";
import LecturerLink from "./LecturerLink";
import { ValueDots } from "./lecturer-blocks";

// מרצה בהעדפת הלקוח שאינו כשיר כרגע — נשאר ברשימה, עם חיווי ניטרלי.
const STAGE_NOTE = { onboarding: "בתהליך קליטה", inactive: "לא פעיל במאגר" };
const stop = (e) => e.stopPropagation();

// שורת מועמד, זהה למומלצים ולשאר המאגר: סימון · תמונה ושם · נקודות ערכים · הרצאות · ⋮.
// השם והתמונה — קישור לכרטיס המרצה; לחיצה על שאר השורה מסמנת או מבטלת בחירה.
// ⋮ — ״שיבוץ ישיר״ למרצה שניר כבר דיבר איתו (בלי לשלוח בקשת זמינות).
export default function LecturerPickRow({ lecturer, selected, onToggle, rank, onDirect, busy }) {
  const note = STAGE_NOTE[lecturer.stageKey];
  return (
    <div onClick={onToggle} className={cn("lec-row lec-pick cursor-pointer transition-colors", selected ? "bg-accent/50" : "hover:bg-muted/40")}>
      <Checkbox checked={selected} onCheckedChange={onToggle} onClick={stop} aria-label={`בחירת ${lecturer.name}`} className="h-5 w-5 rounded-md border-muted-foreground/50 shadow-none data-[state=checked]:border-primary" />
      <div className="flex min-w-0 items-center gap-2.5">
        <LecturerLink lecturerId={lecturer.id} title={`לכרטיס של ${lecturer.name}`} className="shrink-0 rounded-full">
          <LecturerThumb lecturer={lecturer} size="list" />
        </LecturerLink>
        <div className="min-w-0">
          <LecturerLink lecturerId={lecturer.id} title={`לכרטיס של ${lecturer.name}`} className="break-words text-[15px] font-semibold leading-snug text-foreground">
            {lecturer.name}
          </LecturerLink>
          {note && <p className="text-[12px] text-muted-foreground">{note}</p>}
        </div>
      </div>
      <ValueDots rank={rank} />
      <span className="text-center text-[14.5px] font-semibold tabular-nums text-foreground" title={`הרצאות שהתקיימו ב־${MEASUREMENT_MONTHS} החודשים האחרונים`}>{rank?.done ?? 0}</span>
      <div onClick={stop}>
        {onDirect && (
          <DropdownMenu dir="rtl" modal={false}>
            <DropdownMenuTrigger asChild>
              <button type="button" disabled={!!busy} title="פעולות נוספות" aria-label={`פעולות נוספות ל${lecturer.name}`} className="grid h-8 w-6 place-items-center rounded-lg text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-40">
                <MoreVertical className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuItem onSelect={() => onDirect(lecturer.id)} className="gap-2 text-[13px] font-semibold">
                <UserCheck className="h-4 w-4" />
                <span>
                  שיבוץ ישיר
                  <span className="block text-[11.5px] font-normal text-muted-foreground">הזמינות כבר תואמה בשיחה, בלי בקשה</span>
                </span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  );
}
