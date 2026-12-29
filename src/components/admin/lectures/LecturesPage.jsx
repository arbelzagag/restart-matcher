import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { base44 } from "@/api/base44Client";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { DEFAULT_FILTERS, readLecturesPrefs, writeLecturesPrefs } from "@/lib/lectures-prefs";
import { adminLecturesCounts } from "@/lib/lectures-fns";
import LecturesToolbar from "./LecturesToolbar";
import LecturesCalendar from "./LecturesCalendar";
import LecturesArchive from "./LecturesArchive";

// מסך ״הרצאות״ — יומן חודשי (ברירת המחדל), ״התקיימו״ ו״לא יצאו לפועל״, עם סינון מרצים משותף.
// ההרצאות נטענות מהשרת לפי מה שמוצג (חודש / עמוד) — ראו lectures.server.js. מנתוני הלוח הראשי נלקחת
// רק רשימת המרצים (לשמות ולבחירת המרצים), ולכן מגבלת 500 הפניות של הלוח לא חלה על המסך הזה.
// initialStatus — כניסה מהלוח הראשי (״לכל ההרצאות שהתקיימו״): פותח את הלשונית המתאימה, בלי מסננים שנשארו מקודם.
export default function LecturesPage({ initialStatus }) {
  const { lecturers } = useOpportunityStore();
  return <LecturesView lecturers={lecturers} initialStatus={initialStatus} />;
}

// המסך עצמו — רשימת המרצים מגיעה כ-props (מופרד מהמאגר, כדי שאפשר יהיה להציג אותו גם עם נתוני דוגמה).
export function LecturesView({ lecturers, initialStatus }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const today = format(new Date(), "yyyy-MM-dd");

  // המסך מוצג בצד הלקוח בלבד (ssr: false), ולכן אפשר לשחזר את המצב השמור כבר ברינדור הראשון.
  const [prefs, setPrefs] = useState(() => {
    const saved = readLecturesPrefs();
    const base = { ...saved, month: saved.month || today.slice(0, 7) };
    return initialStatus ? { ...base, view: initialStatus === "cancelled" ? "fallen" : "held", lecturers: [], filters: { ...DEFAULT_FILTERS, completed: initialStatus === "completed" } } : base;
  });
  const set = (patch) => setPrefs((p) => ({ ...p, ...patch }));
  const setFilters = (patch) => setPrefs((p) => ({ ...p, filters: { ...p.filters, ...patch } }));
  // מעבר לשונית מתחיל ברשימה מלאה — מסנן שנשאר מהלשונית הקודמת היה מסתיר הרצאות בלי שרואים למה.
  const setView = (view) => setPrefs((p) => (p.view === view ? p : { ...p, view, filters: DEFAULT_FILTERS }));
  const { data: counts } = useQuery({ queryKey: ["lectures", "counts"], queryFn: () => adminLecturesCounts() });

  useEffect(() => {
    const { view, lecturers: ids, month, calStatus, filters } = prefs;
    writeLecturesPrefs({ view, lecturers: ids, month, calStatus, filters });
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

  // עדכון חי: כל שינוי בפנייה (שיבוץ, תיעוד ביצוע, ביטול) מרענן את החודש / העמוד שמוצגים.
  useEffect(() => {
    let timer;
    let off = () => {};
    try {
      off = base44.entities.Opportunity.subscribe(() => {
        clearTimeout(timer);
        timer = setTimeout(() => queryClient.invalidateQueries({ queryKey: ["lectures"] }), 400);
      });
    } catch {
      // אין חיבור לעדכונים חיים — הנתונים מתרעננים בכל כניסה למסך.
    }
    return () => {
      clearTimeout(timer);
      off();
    };
  }, [queryClient]);

  const nameOf = useMemo(() => {
    const names = new Map(lecturers.map((l) => [l.id, l.name]));
    return (id) => names.get(id) || "";
  }, [lecturers]);
  // סדר קבוע — כדי שאותה בחירה תשתמש באותו מטמון של חודש / עמוד.
  const lecturerIds = useMemo(() => [...prefs.lecturers].sort(), [prefs.lecturers]);

  return (
    <div className="min-h-screen bg-board-page pb-10">
      <div className="mx-auto max-w-[1100px] px-4 pt-4 lg:px-6 lg:pt-5">
        <LecturesToolbar
          view={prefs.view}
          setView={setView}
          counts={counts}
          lecturers={lecturers}
          lecturerIds={prefs.lecturers}
          setLecturerIds={(ids) => setPrefs((p) => ({ ...p, lecturers: ids, filters: { ...p.filters, page: 1 } }))}
          calStatus={prefs.calStatus}
          setCalStatus={(calStatus) => set({ calStatus })}
        />
        <div className="mt-4" role="tabpanel" id="lectures-panel" aria-labelledby={`lectures-tab-${prefs.view}`}>
          {prefs.view === "calendar" ? (
            <LecturesCalendar
              month={prefs.month}
              onMonthChange={(month) => set({ month })}
              status={prefs.calStatus}
              lecturerIds={lecturerIds}
              nameOf={nameOf}
              today={today}
              onOpen={rememberScroll}
            />
          ) : (
            <LecturesArchive key={prefs.view} tab={prefs.view} f={prefs.filters} onChange={setFilters} lecturerIds={lecturerIds} nameOf={nameOf} today={today} onOpen={rememberScroll} />
          )}
        </div>
      </div>
    </div>
  );
}