import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import LecturerThumb from "./LecturerThumb";
import { PreferredMark, SystemMark } from "./LecturerMarks";
import ValueMatch from "./ValueMatch";
import LectureHistory from "./LectureHistory";
import { PICK_GRID } from "./pick-grid";

// מרצה בהעדפת הלקוח שאינו כשיר כרגע — נשאר ברשימה, עם חיווי ניטרלי.
const STAGE_NOTE = { onboarding: "בתהליך קליטה", inactive: "לא פעיל במאגר" };

// כרטיס מועמד אופקי, זהה למועמדים ולשאר המאגר — אותו גריד עמודות לכל המרצים:
// בחירה וזהות · התאמת ערכים · הרצאות שהתקיימו. בחירה = סימון טורקיז ומסגרת עדינה, בלי מילוי.
// source: "customer" (העדפת הלקוח) · "system" (המלצת המערכת) · null (שאר המאגר).
// menuSpace — מקום בקצה הכרטיס לכפתור ⋯ שמונח מעליו (הכרטיס עצמו הוא כפתור בחירה, ולכן ה־⋯ לידו ולא בתוכו).
export default function LecturerPickRow({ lecturer, selected, onToggle, source, rank, menuSpace = false }) {
  const note = STAGE_NOTE[lecturer.stageKey];
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={selected}
      className={cn(
        "grid w-full items-center gap-x-4 gap-y-2 rounded-xl border bg-card px-3.5 py-2.5 text-right transition-colors",
        PICK_GRID,
        menuSpace && "pe-11",
        selected ? "border-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.35)]" : "border-border/80 hover:border-board-match/45"
      )}
    >
      <span className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
            selected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40 bg-card"
          )}
        >
          {selected && <Check className="h-3 w-3" strokeWidth={3} />}
        </span>
        <LecturerThumb lecturer={lecturer} size="row" />
        <span className="min-w-0">
          <span className="block break-words text-[15.5px] font-semibold leading-snug text-foreground">{lecturer.name}</span>
          {(source || note) && (
            <span className="mt-1 flex flex-wrap items-center gap-1">
              {source === "customer" && <PreferredMark />}
              {source === "system" && <SystemMark />}
              {note && <span className="rounded-full bg-muted px-1.5 py-px text-[11px] font-semibold text-muted-foreground">{note}</span>}
            </span>
          )}
        </span>
      </span>
      {rank && <ValueMatch rank={rank} />}
      {rank && <LectureHistory done={rank.done} />}
    </button>
  );
}