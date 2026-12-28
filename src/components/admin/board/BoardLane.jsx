import { Fragment, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { sectionsOf } from "@/lib/board-cards";
import { filterTest } from "@/lib/board-filters";
import { stageByStatus } from "@/lib/stages";
import BoardCard from "./BoardCard";
import CompletedRangeToggle from "./CompletedRangeToggle";
import PeriodHeader from "./PeriodHeader";

const PREVIEW = 3;
const SCROLL_FROM = 8;
const needsYou = filterTest("mine");

// שלב אחד בתוך העמודה: מספר השלב, השם והכמות, ומתחתיהם תמיד שלוש פניות; השאר נגללות בגלגלת באותו חלון. ״עוד N״ פותח את כולן באותו מקום,
// מחולקים לקבוצות (דחופות, משך המתנה, קרבת המועד). בחיפוש או בסינון מוצגות כל התוצאות.
export default function BoardLane({ lane, items, tone, expanded, onToggle, lecturerOf, onOpen, range, onRangeChange, filtering }) {
  const [closed, setClosed] = useState({});
  const sections = lane.history ? null : sectionsOf(lane.status, items);
  const more = items.length - PREVIEW;
  const showAll = filtering || expanded || more <= 0;
  // בתצוגה המקוצרת — מה שמחכה להחלטה של ניר תמיד ראשון, כדי שלא יתחבא מאחורי ״עוד N״.
  const ordered = sections ? sections.flatMap((s) => s.items) : items;
  const preview = lane.history ? items : [...ordered].sort((a, b) => Number(!!needsYou(b)) - Number(!!needsYou(a)));
  const card = (o) => <BoardCard key={o.id} o={o} history={lane.history} lecturerOf={lecturerOf} onOpen={() => onOpen(o)} />;
  // רשימה פתוחה וארוכה נגללת בתוך עצמה (עד 60% מגובה המסך), כדי שלא תדחוף את שאר הלוח למטה.
  const scrolls = showAll && items.length > SCROLL_FROM;
  // מצב רגיל: חלון של שלוש שורות בדיוק, וכל השאר בגלילה בתוכו. במסך צר מוצגות שלוש בלבד (board-window ב־index.css).
  const windowed = !showAll;
  const listId = `board-lane-${stageByStatus(lane.status).num}`;

  return (
    <div className="board-lane flex min-w-0 flex-col px-4 pb-2 pt-1.5">
      <div className="board-lane-head min-h-[36px] border-b border-board-line">
        {/* המאגר המלא — בארכיון של ״לוח הרצאות״, מסונן ל״התקיימו״. */}
        {lane.history && (
          <Link
            to="/lectures"
            search={{ status: "held" }}
            aria-label="לכל ההרצאות שהתקיימו"
            className="board-lane-all col-start-1 row-start-1 justify-self-start rounded-md px-1.5 py-1 text-[13px] font-semibold text-primary transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            לכל ההרצאות
          </Link>
        )}
        <div className="col-start-2 row-start-1 flex min-w-0 items-center justify-center gap-2">
        <span aria-hidden="true" className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full text-[12.5px] font-bold tabular-nums ${tone.fill}`}>{stageByStatus(lane.status).num}</span>
        <h3 className="min-w-0 truncate text-[15px] font-bold leading-tight text-board-ink">{lane.label}</h3>
        <span className="text-[14.5px] font-semibold tabular-nums text-board-ink">{items.length}</span>
        {lane.history && <CompletedRangeToggle value={range} onChange={onRangeChange} />}
        </div>
        {more > 0 && !filtering && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={listId}
            aria-label={expanded ? `${lane.label}: הצגת פחות פניות` : `${lane.label}: הצגת עוד ${more} פניות`}
            className="col-start-3 row-start-1 inline-flex h-7 justify-self-end shrink-0 items-center gap-1 rounded-md px-1.5 text-[13px] font-semibold text-primary transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {expanded ? "פחות" : `עוד ${more}`}
            <ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>
      <div id={listId} {...(scrolls || windowed ? { tabIndex: 0, role: "region", "aria-label": `${lane.label}, רשימה נגללת` } : {})} className={`flex flex-col divide-y divide-board-line/70 ${scrolls ? "board-scroll" : windowed ? "board-window" : ""}`}>
        {!items.length && <p className="py-5 text-center text-[13px] text-board-muted">אין פניות בשלב זה</p>}
        {!showAll && preview.map(card)}
        {showAll && (!sections || more <= 0) && preview.map(card)}
        {showAll && sections && more > 0 && sections.map((s) => {
          const open = filtering || !closed[s.key];
          return (
            <Fragment key={s.key}>
              <PeriodHeader label={s.label} count={s.items.length} tone={tone} open={open} onToggle={() => setClosed((c) => ({ ...c, [s.key]: open }))} />
              {open && s.items.map(card)}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}
