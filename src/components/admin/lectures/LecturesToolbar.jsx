import { Archive, CalendarDays, Info } from "lucide-react";
import { CALENDAR_STATUS } from "@/lib/lectures";
import { cn } from "@/lib/utils";
import LecturerMultiSelect from "./LecturerMultiSelect";

const VIEWS = [
  { key: "calendar", label: "יומן", icon: CalendarDays },
  { key: "archive", label: "ארכיון", icon: Archive },
];

// כותרת המסך וסרגל עליון: מתג יומן / ארכיון, וסינון מרצים (אחד או יותר) — משותף לשתי התצוגות.
// ביומן — גם מסנן מצב קצר (הכל · מתוכננות · התקיימו). המסננים המורחבים של הארכיון נמצאים בתוך הארכיון.
// lecturersOff — בארכיון ״בוטלו ← לפני שיבוץ״ לא שובץ מרצה, ולכן סינון המרצים כבוי, עם הסבר קצר לידו.
export default function LecturesToolbar({ view, setView, lecturers, lecturerIds, setLecturerIds, calStatus, setCalStatus, lecturersOff = false }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold leading-tight text-foreground">לוח הרצאות</h1>
          <p className="text-[12.5px] leading-snug text-muted-foreground">
            {view === "calendar" ? "הרצאות מתוכננות ושהתקיימו, לפי חודש" : "כל ההרצאות שהתקיימו ושבוטלו"}
          </p>
        </div>
        <div role="group" aria-label="אופן התצוגה" className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-card p-0.5">
          {VIEWS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              aria-pressed={view === key}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                view === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <LecturerMultiSelect
          lecturers={lecturers}
          value={lecturerIds}
          onChange={setLecturerIds}
          disabled={lecturersOff}
          describedBy={lecturersOff ? "lecturers-off-note" : undefined}
        />
        {lecturersOff && (
          <span id="lecturers-off-note" className="inline-flex items-center gap-1.5 text-[12.5px] leading-snug text-muted-foreground">
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            סינון המרצים לא חל כאן: לפניות האלה לא שובץ מרצה
          </span>
        )}
        {view === "calendar" && (
          <div role="group" aria-label="מצב ההרצאה" className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-card p-0.5">
            {CALENDAR_STATUS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setCalStatus(key)}
                aria-pressed={calStatus === key}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                  calStatus === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
