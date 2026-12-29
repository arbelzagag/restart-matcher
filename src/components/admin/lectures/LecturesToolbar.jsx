import PageHeader from "@/components/PageHeader";
import PageTabs from "@/components/PageTabs";
import { CALENDAR_STATUS, LECTURE_TABS } from "@/lib/lectures";
import { cn } from "@/lib/utils";
import LecturerMultiSelect from "./LecturerMultiSelect";

// כותרת המסך, הלשוניות (עם מונה), וסינון מרצים (אחד או יותר) שמשותף לכולן.
// ביומן — גם מסנן מצב קצר (הכל · מתוכננות · התקיימו). מסנני הרשימות נמצאים בתוך הרשימה.
export default function LecturesToolbar({ view, setView, counts, lecturers, lecturerIds, setLecturerIds, calStatus, setCalStatus }) {
  const tabs = LECTURE_TABS.map((t) => ({ ...t, count: counts?.[t.key] }));
  return (
    <div className="flex flex-col gap-3">
      <PageHeader title="הרצאות" className="mb-2" />
      <PageTabs tabs={tabs} value={view} onChange={setView} label="תצוגות ההרצאות" idPrefix="lectures-tab" panelId="lectures-panel" />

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
