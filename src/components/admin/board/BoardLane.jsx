import { Fragment, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { sectionsOf } from "@/lib/board-cards";
import BoardCard from "./BoardCard";
import CompletedRangeToggle from "./CompletedRangeToggle";
import PeriodHeader from "./PeriodHeader";

// תת־קטגוריה מוכללת: כותרת משנית וקלה, כרטיס אחד בשורה וגלילה פנימית מעבר לכשלושה.
// חלוקה פנימית (תצוגה בלבד): בירור וממתינה לשיבוץ — דחופות / יתר הפניות; בדיקת זמינות — לפי משך ההמתנה;
// מתוכננת — לפי קרבת המועד. הקבוצות פתוחות כברירת מחדל, ובחיפוש או סינון — תמיד פתוחות.
export default function BoardLane({ lane, items, tone, nameOf, onOpen, range, onRangeChange, filtering }) {
  const [closed, setClosed] = useState({});
  const sections = lane.history ? null : sectionsOf(lane.status, items);
  const card = (o, urgentSection) => (
    <BoardCard key={o.id} o={o} history={lane.history} nameOf={nameOf} nameTone={tone.name} urgentSection={urgentSection} onOpen={() => onOpen(o)} />
  );
  return (
    <div className={`flex min-w-0 flex-col rounded-lg p-2.5 ${tone.lane}`}>
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-1 pb-2">
        <span className={`text-[16px] font-semibold leading-tight ${tone.name}`}>{lane.label}</span>
        <span className="rounded-full bg-card px-2 py-0.5 text-[12px] font-bold text-board-muted">{items.length}</span>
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
      {/* הלוח מציג רק את ההרצאות שהתקיימו לאחרונה; המאגר המלא — בארכיון של ״לוח הרצאות״, מסונן ל״התקיימו״. */}
      {lane.history && (
        <Link
          to="/lectures"
          search={{ status: "held" }}
          className="mt-2 inline-flex items-center justify-center gap-1 self-center rounded-md px-2 py-1 text-[12.5px] font-semibold text-primary transition-colors hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          לכל ההרצאות שהתקיימו
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}