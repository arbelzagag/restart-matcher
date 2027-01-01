import { useRef } from "react";
import { CALENDAR_STATUS, LECTURE_TABS } from "@/lib/lectures";
import { cn } from "@/lib/utils";
import LecturerMultiSelect from "./LecturerMultiSelect";

// כותרת המסך, הלשוניות (עם מונה), וסינון מרצים (אחד או יותר) שמשותף לכולן.
// ביומן — גם מסנן מצב קצר (הכל · מתוכננות · התקיימו). מסנני הרשימות נמצאים בתוך הרשימה.
export default function LecturesToolbar({ view, setView, counts, lecturers, lecturerIds, setLecturerIds, calStatus, setCalStatus }) {
  const tabs = useRef({});
  // מקלדת: חיצים בין הלשוניות (בעברית — שמאלה היא הבאה).
  const onKeyDown = (e) => {
    const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = LECTURE_TABS.findIndex((t) => t.key === view);
    const next = LECTURE_TABS[(i + step + LECTURE_TABS.length) % LECTURE_TABS.length].key;
    setView(next);
    tabs.current[next]?.focus();
  };
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-[22px] font-bold leading-tight text-foreground">הרצאות</h1>
      <div role="tablist" aria-label="תצוגות ההרצאות" onKeyDown={onKeyDown} className="flex items-end gap-6 border-b border-border">
        {LECTURE_TABS.map(({ key, label }) => {
          const on = view === key;
          return (
            <button
              key={key}
              ref={(el) => { tabs.current[key] = el; }}
              id={`lectures-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls="lectures-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => setView(key)}
              className={cn(
                "-mb-px inline-flex h-10 items-center gap-1.5 whitespace-nowrap border-b-2 text-[14.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                on ? "border-primary font-bold text-foreground" : "border-transparent font-medium text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
              {counts?.[key] != null && <span className="text-[13px] font-medium tabular-nums text-muted-foreground">{counts[key]}</span>}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <LecturerMultiSelect lecturers={lecturers} value={lecturerIds} onChange={setLecturerIds} />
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
