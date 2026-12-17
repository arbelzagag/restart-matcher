import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import LecturerThumb from "./LecturerThumb";
import LecturerLink from "./LecturerLink";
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
// השם והתמונה — קישור לכרטיס המרצה בכרטיסייה חדשה; לחיצה על שאר הכרטיס מסמנת או מבטלת בחירה.
// הכרטיס הוא div עם role="button" (ולא <button>), כי קישור בתוך כפתור אינו HTML תקין.
export default function LecturerPickRow({ lecturer, selected, onToggle, source, rank, menuSpace = false }) {
  const note = STAGE_NOTE[lecturer.stageKey];
  const onKey = (e) => {
    if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    onToggle?.();
  };
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={onKey}
      aria-pressed={selected}
      className={cn(
        "grid w-full cursor-pointer items-center gap-x-4 gap-y-2 rounded-xl border bg-card px-3.5 py-2.5 text-right transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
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
        <LecturerLink lecturerId={lecturer.id} newTab title={`לכרטיס של ${lecturer.name} (בכרטיסייה חדשה)`} className="shrink-0 rounded-full">
          <LecturerThumb lecturer={lecturer} size="row" />
        </LecturerLink>
        <span className="min-w-0">
          <LecturerLink lecturerId={lecturer.id} newTab title={`לכרטיס של ${lecturer.name} (בכרטיסייה חדשה)`} className="block break-words text-[15.5px] font-semibold leading-snug text-foreground underline-offset-4 hover:text-primary hover:underline">
            {lecturer.name}
          </LecturerLink>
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
    </div>
  );
}