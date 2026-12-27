import { Fragment, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { sectionsOf } from "@/lib/board-cards";
import { filterTest } from "@/lib/board-filters";

const needsYou = filterTest("mine");
import BoardCard from "./BoardCard";
import CompletedRangeToggle from "./CompletedRangeToggle";
import PeriodHeader from "./PeriodHeader";

// תת־קטגוריה מוכללת: כותרת משנית וקלה, כרטיס אחד בשורה וגלילה פנימית מעבר לכשלושה.
// חלוקה פנימית (תצוגה בלבד): בירור וממתינה לשיבוץ — דחופות / יתר הפניות; בדיקת זמינות — לפי משך ההמתנה;
// מתוכננת — לפי קרבת המועד. הקבוצות פתוחות כברירת מחדל, ובחיפוש או סינון — תמיד פתוחות.
export default function BoardLane({ lane, items, tone, nameOf, lecturerOf, onOpen, range, onRangeChange, olderUnpaid = 0, filtering }) {
  const [closed, setClosed] = useState({});
  const sections = lane.history ? null : sectionsOf(lane.status, items);
  // כמה כרטיסים בעמודה מחכים להחלטה של ניר — אותו כלל של המסנן ״דורשות טיפול״.
  const todo = lane.history ? 0 : items.filter(needsYou).length;
  const card = (o, urgentSection) => (
    <BoardCard key={o.id} o={o} history={lane.history} nameOf={nameOf} lecturerOf={lecturerOf} nameTone={tone.name} urgentSection={urgentSection} onOpen={() => onOpen(o)} />
  );
  return (
    <div className={`flex min-w-0 flex-col rounded-lg p-2.5 ${tone.lane}`}>
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-1 pb-2">
        <span className={`text-[16px] font-semibold leading-tight ${tone.name}`}>{lane.label}</span>
        <span className="rounded-full bg-card px-2 py-0.5 text-[12px] font-bold text-board-muted">{items.length}</span>
        {todo > 0 && (
          <span className={`rounded-full px-2 py-0.5 text-[12px] ${lane.status === "אושרה" ? "bg-accent font-semibold text-primary ring-1 ring-inset ring-primary/25" : "bg-board-ink font-bold text-card"}`} title="כרטיסים שמחכים להחלטה שלך">
            {todo} לטיפול
          </span>
        )}
        {lane.history && <CompletedRangeToggle value={range} onChange={onRangeChange} />}
      </div>
      {items.length ? (
        <div data-board-lane={lane.status} className="flex max-h-[330px] flex-col gap-2 overflow-y-auto">
          {sections
            ? sections.map((s) => {
                const open = filtering || !closed[s.key];
                return (
                  <Fragment key={s.key}>
                    <PeriodHeader label={s.label} count={s.items.length} tone={tone} open={open} onToggle={() => setClosed((c) => ({ ...c, [s.key]: open }))} />
                    {open && s.items.map((o) => card(o, s.key === "urgent"))}
                  </Fragment>
                );
              })
            : items.map((o) => card(o, false))}
        </div>
      ) : (
        <div className="px-3 py-4 text-center text-[12.5px] text-board-muted">אין פניות בשלב זה</div>
      )}
      {/* הרצאות ישנות מהטווח שעוד לא סומנו — כדי שתשלום פתוח לא ייעלם מהלוח בשקט. */}
      {lane.history && olderUnpaid > 0 && (
        <button
          type="button"
          onClick={() => onRangeChange(0)}
          className="mt-2 self-center rounded-md px-2 py-1 text-[12.5px] font-semibold text-board-muted underline-offset-2 transition-colors hover:text-board-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {olderUnpaid === 1 ? "עוד הרצאה אחת ישנה יותר שעוד לא הושלמה · הצגה" : `עוד ${olderUnpaid} הרצאות ישנות יותר שעוד לא הושלמו · הצגה`}
        </button>
      )}
      {/* הלוח מציג רק הרצאות שעוד לא הושלמו; המאגר המלא והרשימה ״הושלמו״ — בארכיון של ״לוח הרצאות״. */}
      {lane.history && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3">
          <ArchiveLink status="completed">הושלמו</ArchiveLink>
          <ArchiveLink status="held">לכל ההרצאות שהתקיימו</ArchiveLink>
        </div>
      )}
    </div>
  );
}

function ArchiveLink({ status, children }) {
  return (
    <Link
      to="/lectures"
      search={{ status }}
      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12.5px] font-semibold text-primary transition-colors hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      {children}
      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
    </Link>
  );
}
