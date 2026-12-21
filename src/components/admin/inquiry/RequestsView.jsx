import { useState } from "react";
import { UserPlus } from "lucide-react";
import { RESPONSE_ORDER, responseGroupOf } from "@/lib/response-groups";
import { approvalValid } from "@/lib/approval-validity";
import LecturerCounters from "./LecturerCounters";
import LecturerResponses from "./LecturerResponses";

const MORE = "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-board-match/35 bg-card px-3 text-[12.5px] font-semibold text-board-match transition-colors hover:bg-board-match-soft";

// לשונית בקשות הזמינות: סיכום מצב (שמשמש גם לסינון) והבקשות בקבוצות לפי מצב התשובה.
// בכל קבוצה המרצה שהלקוח ביקש ראשון, ואחריו מי שהאישור שלו תקף; השיבוץ עצמו — מהכרטיס של המרצה שאישר (onAssign), בלי אזור שיבוץ נפרד.
// ranks — סיכום ההתאמה מהדירוג הקיים, מוצג ליד מי שאישר זמינות לצורך החלטת השיבוץ.
export default function RequestsView({ live, byId, preferred, onMore, opportunity, onAssign, ranks, ...rowProps }) {
  const [filter, setFilter] = useState("all");
  const rows = live
    .filter((r) => byId.get(r.lecturerId) && (filter === "all" || responseGroupOf(r) === filter))
    .map((r) => {
      const group = responseGroupOf(r);
      return { invite: r, lecturer: byId.get(r.lecturerId), group, valid: group === "approved" && approvalValid(r, opportunity), rank: ranks?.get(r.lecturerId) };
    })
    .sort((a, b) => RESPONSE_ORDER.indexOf(a.group) - RESPONSE_ORDER.indexOf(b.group) ||
      Number(preferred.has(b.invite.lecturerId)) - Number(preferred.has(a.invite.lecturerId)) || Number(b.valid) - Number(a.valid));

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
        {/* זמין גם אחרי שמרצה אישר — אפשר לפנות לעוד מרצים עד השיבוץ. */}
        <button type="button" onClick={onMore} className={MORE}>
          <UserPlus className="h-3.5 w-3.5" /> פנייה למרצים נוספים
        </button>
      </div>
      {rows.length ? (
        <LecturerResponses rows={rows} preferred={preferred} onAssign={onAssign} {...rowProps} />
      ) : (
        <p className="py-2 text-[13px] text-muted-foreground">אין בקשות במצב שנבחר</p>
      )}
    </>
  );
}