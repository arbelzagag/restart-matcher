import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { monthName } from "@/lib/board-overview";
import WeekDays from "./WeekDays";
import MonthGrid from "./MonthGrid";
import { CARD, TITLE, LINK } from "./overview-styles";

const VIEWS = [{ key: "week", label: "שבוע" }, { key: "month", label: "חודש" }];

// השבוע או החודש בRestory — מתג מקומי לתצוגה בלבד.
export default function CalendarCard({ opps, lecturerOf }) {
  const [view, setView] = useState("week");
  return (
    <section aria-labelledby="board-week" className={`${CARD} board-week`}>
      <div className="flex items-center gap-3">
        <h2 id="board-week" className={TITLE}>{view === "week" ? "השבוע בRestory" : monthName()}</h2>
        <div role="tablist" aria-label="תצוגה" className="flex rounded-full bg-secondary p-0.5">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              type="button"
              role="tab"
              aria-selected={view === v.key}
              onClick={() => setView(v.key)}
              className={`h-6 rounded-full px-3 text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${view === v.key ? "bg-card text-board-ink shadow-sm" : "text-board-ink/80 hover:text-board-ink"}`}
            >
              {v.label}
            </button>
          ))}
        </div>
        <Link to="/lectures" className={`${LINK} ms-auto`}>ללוח ההרצאות</Link>
      </div>
      {view === "week" ? <WeekDays opps={opps} lecturerOf={lecturerOf} /> : <MonthGrid opps={opps} lecturerOf={lecturerOf} />}
    </section>
  );
}