import { CircleHelp } from "lucide-react";
import BoardPopover from "./BoardPopover";

// כפתור שמור: מופיע במקומו בלוח, אבל ההחלטה איך הוא יעבוד עוד לא התקבלה. לחיצה מציגה מה נשאר להחליט — לא נשמר ולא נשלח כלום.
export default function PendingDecision({ trigger, title, open = [], note = "טרם הוחלט · נבנה בהמשך" }) {
  return (
    <BoardPopover trigger={trigger} title={title} headClass="bg-secondary text-board-ink" width="w-64">
      {open.length > 0 && (
        <ul className="space-y-1 px-3 py-2">
          {open.map((o) => (
            <li key={o} className="text-[13px] text-board-muted">{o}</li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-semibold text-signal-pending">
        <CircleHelp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {note}
      </div>
    </BoardPopover>
  );
}
