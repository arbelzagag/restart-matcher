import { useState } from "react";
import { UserCheck, UserPlus } from "lucide-react";
import { RESPONSE_ORDER, responseGroupOf } from "@/lib/response-groups";
import { cn } from "@/lib/utils";
import LecturerCounters from "./LecturerCounters";
import LecturerResponses from "./LecturerResponses";

const ACTION = "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border bg-card px-3 text-[12.5px] font-semibold transition-colors";
const MORE = cn(ACTION, "border-board-match/35 text-board-match hover:bg-board-match-soft");

// לשונית בקשות הזמינות: סיכום מצב (שמשמש גם לסינון), רשימה לפי סדר הטיפול, ופעולה משנית אחת —
// מעבר לשיבוץ כשיש מי שאישר זמינות, אחרת פנייה למרצים נוספים.
export default function RequestsView({ live, byId, preferred, onMore, canAssign, ...rowProps }) {
  const [filter, setFilter] = useState("all");
  const approved = live.some((r) => responseGroupOf(r) === "approved");
  const rows = live
    .filter((r) => byId.get(r.lecturerId) && (filter === "all" || responseGroupOf(r) === filter))
    .map((r) => ({ invite: r, lecturer: byId.get(r.lecturerId), group: responseGroupOf(r) }))
    .sort((a, b) => RESPONSE_ORDER.indexOf(a.group) - RESPONSE_ORDER.indexOf(b.group));
  const toAssign = () => document.getElementById("assign")?.scrollIntoView({ behavior: "smooth", block: "start" });

  if (!live.length) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 py-1">
        <p className="text-[13px] text-muted-foreground">עוד לא נשלחו בקשות זמינות</p>
        <button type="button" onClick={onMore} className={MORE}>
          <UserPlus className="h-3.5 w-3.5" /> לבחירת מרצים
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LecturerCounters invited={live} filter={filter} onFilter={setFilter} />
        {approved ? (
          canAssign && (
            <button
              type="button"
              onClick={toAssign}
              className={cn(ACTION, "border-[hsl(144_56%_34%)]/40 text-[hsl(144_56%_28%)] hover:bg-[hsl(144_45%_94%)]")}
            >
              <UserCheck className="h-3.5 w-3.5" /> מעבר לשיבוץ
            </button>
          )
        ) : (
          <button type="button" onClick={onMore} className={MORE}>
            <UserPlus className="h-3.5 w-3.5" /> פנייה למרצים נוספים
          </button>
        )}
      </div>
      {rows.length ? (
        <LecturerResponses rows={rows} preferred={preferred} {...rowProps} />
      ) : (
        <p className="py-2 text-[13px] text-muted-foreground">אין בקשות במצב שנבחר</p>
      )}
    </>
  );
}