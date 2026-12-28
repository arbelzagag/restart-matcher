import { Fragment, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronLeft } from "lucide-react";
import { sectionsOf } from "@/lib/board-cards";
import { filterTest } from "@/lib/board-filters";
import { stageByStatus } from "@/lib/stages";
import BoardCard from "./BoardCard";
import CompletedRangeToggle from "./CompletedRangeToggle";
import PeriodHeader from "./PeriodHeader";

const PREVIEW = 3;
const needsYou = filterTest("mine");

// שלב אחד בתוך העמודה: מספר השלב, השם והכמות, ומתחתיהם שלושה כרטיסים. ״עוד N״ פותח את כולם באותו מקום,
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
  const listId = `board-lane-${stageByStatus(lane.status).num}`;

  return (
    <div className="flex min-w-0 flex-col px-3.5 pb-3.5 pt-3">
      <div className="mb-2 flex min-h-7 items-center gap-2">
        <span aria-hidden="true" className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full text-[12.5px] font-bold tabular-nums ${tone.fill}`}>{stageByStatus(lane.status).num}</span>
        <h3 className="min-w-0 truncate text-[15px] font-semibold leading-tight text-board-ink">{lane.label}</h3>
        <span className="text-[14px] tabular-nums text-board-muted">{items.length}</span>
        {lane.history && <CompletedRangeToggle value={range} onChange={onRangeChange} />}
        {more > 0 && !filtering && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={listId}
            aria-label={expanded ? `${lane.label}: הצגת פחות פניות` : `${lane.label}: הצגת עוד ${more} פניות`}
            className="ms-auto inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-1.5 text-[13px] font-semibold text-primary transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {expanded ? "פחות" : `עוד ${more}`}
            <ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>
      <div id={listId} className="flex flex-col gap-2">
        {!items.length && <p className="rounded-lg border border-dashed border-board-line py-5 text-center text-[13px] text-board-muted">אין פניות בשלב זה</p>}
        {!showAll && preview.slice(0, PREVIEW).map(card)}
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
      {/* המאגר המלא — בארכיון של ״לוח הרצאות״, מסונן ל״התקיימו״. */}
      {lane.history && (
        <Link
          to="/lectures"
          search={{ status: "held" }}
          className="mt-2 inline-flex items-center gap-1 self-center rounded-md px-2 py-1 text-[13px] font-semibold text-primary transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          לכל ההרצאות שהתקיימו
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
