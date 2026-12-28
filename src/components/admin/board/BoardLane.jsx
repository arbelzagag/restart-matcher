import { Fragment, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { LANE_COLUMNS, sectionsOf } from "@/lib/board-cards";
import { filterTest } from "@/lib/board-filters";
import { daysUntil } from "@/lib/next-action";
import { stageByStatus } from "@/lib/stages";
import BoardCard from "./BoardCard";
import CompletedRangeToggle from "./CompletedRangeToggle";
import PeriodHeader from "./PeriodHeader";

const PREVIEW = 3;
const SCROLL_FROM = 8;
const needsYou = filterTest("mine");

// באיזה עמוד עמד כל שלב — כדי שחזרה מפנייה תחזיר לאותן שלוש פניות. נשמר עד רענון הדף.
const lastPage = new Map();

const isPast = (o) => !!o.date && daysUntil(o.date) < 0;
// סינון בתוך שלב פתוח — רק מה שבאמת מצמצם את הרשימה.
const QUICK = [
  { key: "past", label: "המועד עבר", test: isPast },
  { key: "mine", label: "דורשות טיפול", test: (o) => !!needsYou(o) },
];
// כותרת העמודה בצבע המספרים שמתחתיה; ״ממתינים״ נשאר אפור, כי המתנה אינה בעיה.
const COLUMN_TONE = { "אישרו": "text-signal-ok", "מועד אחר": "text-signal-alt", "סירבו": "text-signal-declined" };
const LINK = "inline-flex min-h-8 items-center gap-1 rounded-md px-2 text-[13px] font-medium text-primary transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

// שלב אחד בתוך הקטגוריה: שם וכמות, כותרות העמודות פעם אחת, ושלוש פניות. החיצים מחליפים לשלוש הבאות בלי להזיז את הלוח;
// ״כל N הפניות״ פותח את כולן באותו מקום,
// עם גלילה פנימית, סינון קצר וחלוקה לקבוצות (דחופות, משך המתנה, קרבת המועד). בחיפוש מוצגות כל התוצאות.
export default function BoardLane({ lane, items, tone, expanded, onToggle, lecturerOf, onOpen, onLog, touches, range, onRangeChange, filtering }) {
  const [closed, setClosed] = useState({});
  const [quick, setQuick] = useState("all");
  const [turned, setTurned] = useState(() => lastPage.get(lane.status) || 0);
  // הגובה ננעל במעבר הראשון, כדי שעמוד אחרון חלקי לא יקפיץ את הלוח.
  const [minHeight, setMinHeight] = useState(0);
  const body = useRef(null);
  const more = items.length - PREVIEW;
  const lastIndex = Math.max(0, Math.ceil(items.length / PREVIEW) - 1);
  const page = Math.min(turned, lastIndex);
  const turn = (to) => {
    if (to < 0 || to > lastIndex) return;
    setMinHeight((h) => Math.max(h, body.current?.offsetHeight || 0));
    lastPage.set(lane.status, to);
    setTurned(to);
  };
  const showAll = filtering || expanded || more <= 0;
  const chips = expanded && more > 0 && !filtering && !lane.history
    ? QUICK.map((q) => ({ ...q, n: items.filter(q.test).length })).filter((q) => q.n > 0 && q.n < items.length) : [];
  const active = chips.find((q) => q.key === quick);
  const list = active ? items.filter(active.test) : items;
  const sections = lane.history || active ? null : sectionsOf(lane.status, items);
  // בתצוגה המקוצרת — מה שמחכה להחלטה של ניר תמיד ראשון, כדי שלא יתחבא מאחורי ״כל N הפניות״.
  const ordered = sections ? sections.flatMap((s) => s.items) : list;
  const preview = lane.history || active ? list : [...ordered].sort((a, b) => Number(!!needsYou(b)) - Number(!!needsYou(a)));
  const card = (o) => <BoardCard key={o.id} o={o} history={lane.history} lecturerOf={lecturerOf} onOpen={() => onOpen(o)} onLog={() => onLog(o)} touches={touches} />;
  // רשימה פתוחה וארוכה נגללת בתוך עצמה (עד 60% מגובה המסך), כדי שלא תדחוף את שאר הלוח למטה.
  const scrolls = showAll && list.length > SCROLL_FROM;
  const num = stageByStatus(lane.status).num;
  const listId = `board-lane-${num}`;
  const what = lane.history ? "ההרצאות" : "הפניות";
  const cols = LANE_COLUMNS[lane.status];

  return (
    <div className="board-lane flex min-w-0 flex-col px-5 pb-2 pt-3">
      <div className="board-lane-head min-h-[36px]">
        <div className="col-start-2 row-start-1 flex min-w-0 items-center justify-center gap-2">
          <h3 className="min-w-0 truncate text-[15px] font-semibold leading-tight text-board-ink">{lane.label}</h3>
          <span className="rounded-full bg-board-page px-2 text-[12.5px] font-medium leading-5 tabular-nums text-board-ink">{items.length}</span>
        </div>
        {lane.history && <div className="col-start-3 row-start-1 justify-self-end"><CompletedRangeToggle value={range} onChange={onRangeChange} /></div>}
      </div>
      {chips.length > 0 && (
        <div role="group" aria-label={`סינון ב${lane.label}`} className="mb-1 flex flex-wrap justify-center gap-1.5">
          {[{ key: "all", label: "הכול", n: items.length }, ...chips].map((q) => {
            const on = q.key === (active?.key || "all");
            return (
              <button key={q.key} type="button" aria-pressed={on} onClick={() => setQuick(q.key)} className={`inline-flex min-h-7 items-center gap-1 rounded-full px-3 text-[12.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${on ? "bg-primary/10 font-semibold text-primary" : "bg-board-page text-board-ink hover:bg-secondary"}`}>
                {q.label} <span className="tabular-nums">{q.n}</span>
              </button>
            );
          })}
        </div>
      )}
      <div id={listId} ref={body} style={showAll ? undefined : { minHeight }} {...(scrolls ? { tabIndex: 0, role: "region", "aria-label": `${lane.label}, רשימה נגללת` } : {})} className={`flex flex-col divide-y divide-board-line/60 ${scrolls ? "board-scroll" : ""}`}>
        {items.length > 0 && (
          <div aria-hidden="true" className="board-cols px-2 text-[12px] text-board-muted">
            {cols.side.length > 0 && <span className="board-row-side board-counters" style={{ "--cols": cols.side.length }}>{cols.side.map((c) => <span key={c} className={COLUMN_TONE[c] || (c === "מרצה" ? "board-side-lecturer indent-[34px]" : undefined)}>{c}</span>)}</span>}
            <span className={`board-cols-end ${num >= 5 ? "pe-5" : ""}`}>{cols.end}</span>
          </div>
        )}
        {!items.length && <p className="py-5 text-center text-[13px] text-board-muted">אין פניות בשלב זה</p>}
        {!showAll && preview.slice(page * PREVIEW, (page + 1) * PREVIEW).map(card)}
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
      {((more > 0 && !filtering) || lane.history) && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 border-t border-board-line/60 pt-1.5">
          {!showAll && (
            <div role="group" aria-label={`דפדוף ב${lane.label}`} className="flex items-center">
              <Arrow icon={ChevronRight} label={`${lane.label}: הקודמות`} off={page === 0} onClick={() => turn(page - 1)} />
              <Range from={page * PREVIEW + 1} to={Math.min(items.length, (page + 1) * PREVIEW)} total={items.length} />
              <Arrow icon={ChevronLeft} label={`${lane.label}: הבאות`} off={page === lastIndex} onClick={() => turn(page + 1)} />
            </div>
          )}
          {more > 0 && !filtering && (
            <button type="button" onClick={() => { setQuick("all"); lastPage.delete(lane.status); setTurned(0); setMinHeight(0); onToggle(); }} aria-expanded={expanded} aria-controls={listId} aria-label={expanded ? `${lane.label}: להציג פחות` : `${lane.label}: כל ${items.length} ${what}`} className={LINK}>
              {expanded ? "להציג פחות" : `כל ${items.length} ${what}`}
              <ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
            </button>
          )}
          {/* המאגר המלא — בארכיון של ״לוח הרצאות״, מסונן ל״התקיימו״. */}
          {lane.history && <Link to="/lectures" search={{ status: "held" }} aria-label="לארכיון ההרצאות שהתקיימו" className={LINK}>לארכיון ←</Link>}
        </div>
      )}
    </div>
  );
}

// חץ בקצה הרשימה נשאר במקומו גם כשאין לאן להמשיך — חיוור, ולא נעלם.
function Arrow({ icon: Icon, label, off, onClick }) {
  return (
    <button type="button" aria-label={label} aria-disabled={off} onClick={onClick} className={`grid h-8 w-8 place-items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${off ? "cursor-default text-board-muted/40" : "text-primary hover:bg-accent"}`}>
      <Icon className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
    </button>
  );
}

function Range({ from, to, total }) {
  return (
    <span aria-live="polite" aria-atomic="true" className="min-w-[78px] text-center text-[13px] tabular-nums text-board-ink">
      {from === to ? from : <bdi dir="ltr">{from}–{to}</bdi>} מתוך {total}
    </span>
  );
}
