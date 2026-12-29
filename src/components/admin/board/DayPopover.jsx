import { fmtDay } from "@/lib/board-overview";
import BoardPopover from "./BoardPopover";
import WeekEvent from "./WeekEvent";

// לחיצה על יום בשבוע או בחודש — ההרצאות והמועדים של אותו יום.
export default function DayPopover({ d, lecturerOf, trigger }) {
  return (
    <BoardPopover title={`יום ${d.name} · ${fmtDay(d.day)}`} headClass="bg-secondary text-board-ink" align="center" trigger={trigger}>
      {d.events.map((e) => <div key={e.o.id} className="p-1.5"><WeekEvent e={e} lecturerOf={lecturerOf} /></div>)}
    </BoardPopover>
  );
}