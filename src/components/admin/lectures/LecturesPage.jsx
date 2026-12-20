import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { format } from "date-fns";
import { Presentation, SearchX, X } from "lucide-react";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { inDisplayScope } from "@/lib/display-scope";
import { countByKind, matchesLecture, sortHeld, sortPlanned, toLectures } from "@/lib/lectures";
import { readLecturesPrefs, writeLecturesPrefs } from "@/lib/lectures-prefs";
import LecturesToolbar from "./LecturesToolbar";
import LecturesList from "./LecturesList";
import LecturesCalendar from "./LecturesCalendar";

// מסך ״לוח הרצאות״ — מאגר אחד לכל ההרצאות (מתוכננות ושהתקיימו), ברשימה או ביומן חודשי.
// הנתונים: אותם נתונים שהלוח הראשי כבר טוען (useOpportunityStore), באותו היקף תצוגה — בלי קריאות שרת נוספות.
// מגבלה ידועה: listOpportunityViews טוען עד 500 פניות. כשהמאגר יתקרב לכך, יש לעבור לשאילתת שרת ייעודית
// להרצאות לפי טווח תאריכים — אחרת הרצאות ישנות ייעלמו מהמסך בשקט.
// initialStatus — כניסה מהלוח הראשי (״לכל ההרצאות שהתקיימו״): פותח רשימה מסוננת, בלי חיפוש ומרצה שנשארו מקודם.
export default function LecturesPage({ initialStatus }) {
  const { opportunities, lecturers } = useOpportunityStore();
  return <LecturesView opportunities={opportunities} lecturers={lecturers} initialStatus={initialStatus} />;
}

// המסך עצמו — מקבל את הנתונים כ-props (מופרד מהמאגר, כדי שאפשר יהיה להציג אותו גם עם נתוני דוגמה).
export function LecturesView({ opportunities, lecturers, initialStatus }) {
  const navigate = useNavigate();
  const today = format(new Date(), "yyyy-MM-dd");

  // המסך מוצג בצד הלקוח בלבד (ssr: false), ולכן אפשר לשחזר את המצב השמור כבר ברינדור הראשון.
  const [prefs, setPrefs] = useState(() => {
    const saved = readLecturesPrefs();
    const base = { ...saved, month: saved.month || today.slice(0, 7) };
    return initialStatus ? { ...base, view: "list", status: initialStatus, query: "", lecturer: "" } : base;
  });
  const set = (patch) => setPrefs((p) => ({ ...p, ...patch }));

  useEffect(() => {
    const { view, status, lecturer, query, month } = prefs;
    writeLecturesPrefs({ view, status, lecturer, query, month });
  }, [prefs]);

  // חזרה מעמוד פנייה — לאותו מיקום גלילה; פעם אחת בלבד, כדי שכניסה רגילה למסך תתחיל מלמעלה.
  // הפרמטר ?status= מהלוח הראשי כבר נקלט במצב — מסירים אותו מהכתובת, כדי שרענון לא ידרוס בחירה חדשה.
  useEffect(() => {
    const { scroll } = readLecturesPrefs();
    writeLecturesPrefs({ scroll: 0 });
    if (initialStatus) navigate({ to: "/lectures", search: {}, replace: true });
    else if (scroll) requestAnimationFrame(() => window.scrollTo(0, scroll));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const rememberScroll = () => writeLecturesPrefs({ scroll: window.scrollY });

  const nameOf = useMemo(() => {
    const names = new Map(lecturers.map((l) => [l.id, l.name]));
    return (id) => names.get(id) || "";
  }, [lecturers]);

  const all = useMemo(() => toLectures(opportunities.filter(inDisplayScope)), [opportunities]);
  const filtered = useMemo(
    () => all.filter((l) => matchesLecture(l, prefs, nameOf)),
    [all, prefs, nameOf]
  );
  const totals = useMemo(() => countByKind(all), [all]);
  const counts = useMemo(() => countByKind(filtered), [filtered]);
  const visible = prefs.status === "all" ? filtered : filtered.filter((l) => l.kind === prefs.status);
  const planned = useMemo(() => sortPlanned(visible.filter((l) => l.kind === "planned")), [visible]);
  const held = useMemo(() => sortHeld(visible.filter((l) => l.kind === "held")), [visible]);

  // רק מרצים שיש להם הרצאות, לפי א״ב.
  const lecturerOptions = useMemo(() => {
    const ids = new Set(all.map((l) => l.lecturer).filter(Boolean));
    return lecturers.filter((l) => ids.has(l.id)).sort((a, b) => String(a.name).localeCompare(String(b.name), "he"));
  }, [all, lecturers]);

  const filtering = prefs.status !== "all" || !!prefs.lecturer || prefs.query.trim() !== "";
  const clear = () => set({ status: "all", lecturer: "", query: "" });

  return (
    <div className="min-h-screen bg-board-page pb-10">
      <div className="mx-auto max-w-[1100px] px-4 pt-4 lg:px-6 lg:pt-5">
        <LecturesToolbar
          totals={totals}
          counts={counts}
          status={prefs.status}
          setStatus={(status) => set({ status })}
          lecturers={lecturerOptions}
          lecturer={prefs.lecturer}
          setLecturer={(lecturer) => set({ lecturer })}
          query={prefs.query}
          setQuery={(query) => set({ query })}
          view={prefs.view}
          setView={(view) => set({ view })}
          onClear={filtering ? clear : null}
        />
        <div className="mt-4">
          {all.length === 0 ? (
            <EmptyState title="עדיין אין הרצאות" hint="הרצאה מופיעה כאן מרגע ששובץ לה מרצה, ונשארת גם אחרי שהתקיימה" />
          ) : prefs.view === "calendar" ? (
            <LecturesCalendar
              lectures={visible}
              month={prefs.month}
              onMonthChange={(month) => set({ month })}
              nameOf={nameOf}
              today={today}
              onOpen={rememberScroll}
            />
          ) : visible.length === 0 ? (
            <EmptyState title="לא נמצאו הרצאות שמתאימות לסינון" onClear={clear} />
          ) : (
            <LecturesList planned={planned} held={held} status={prefs.status} nameOf={nameOf} today={today} onOpen={rememberScroll} />
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ title, hint, onClear }) {
  const Icon = onClear ? SearchX : Presentation;
  return (
    <div role="status" className="mx-auto mt-6 flex max-w-md flex-col items-center rounded-xl border border-board-line bg-card px-6 py-8 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-board-muted">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 text-[16px] font-semibold text-board-ink">{title}</p>
      {hint && <p className="mt-1 text-[13px] leading-relaxed text-board-muted">{hint}</p>}
      {onClear && (
        <button type="button" onClick={onClear} className="btn-secondary mt-4 h-9 text-[13.5px]">
          <X className="h-4 w-4" aria-hidden="true" /> ניקוי סינון
        </button>
      )}
    </div>
  );
}
