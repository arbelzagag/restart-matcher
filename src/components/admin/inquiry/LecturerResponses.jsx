import { RESPONSE_ORDER } from "@/lib/response-groups";
import { cn } from "@/lib/utils";
import ResponseRow from "./ResponseRow";

// כותרת כל קבוצה — מצב התשובה מוצג פעם אחת כאן, ולא שוב בכל כרטיס.
const GROUPS = {
  approved: { title: "אישרו זמינות", text: "text-signal-ok", dot: "bg-signal-ok" },
  interested: { title: "מעוניינים · מועד פתוח", text: "text-[#4b3db0]", dot: "bg-[#7f72dc]" },
  pending: { title: "ממתינים לתשובה", text: "text-signal-wait", dot: "bg-signal-wait" },
  alt: { title: "הציעו מועד חלופי", text: "text-signal-alt", dot: "bg-signal-alt" },
  declined: { title: "לא זמינים", text: "text-muted-foreground", dot: "bg-muted-foreground/40" },
};

// בקשות הזמינות בקבוצות לפי מצב התשובה: אישרו · ממתינים · הציעו מועד חלופי · לא זמינים.
// כל בקשה פעילה מופיעה פעם אחת, בקבוצה של מצבה. הצעת מועד חלופי אינה אישור למועד המקורי.
export default function LecturerResponses({ rows, preferred, onAssign, onCancelInvite, onAltDate, onRecord, onClearAnswer, busy, waDetails }) {
  const groups = RESPONSE_ORDER.map((key) => ({ key, items: rows.filter((r) => r.group === key) })).filter((g) => g.items.length);
  return (
    <div className="space-y-3">
      {groups.map(({ key, items }) => (
        <section key={key} aria-label={GROUPS[key].title} className="space-y-1.5">
          <h3 className={cn("flex items-center gap-1.5 text-[12.5px] font-bold", GROUPS[key].text)}>
            <span className={cn("h-1.5 w-1.5 rounded-full", GROUPS[key].dot)} aria-hidden="true" />
            {GROUPS[key].title}
          </h3>
          {items.map((r) => (
            <ResponseRow
              key={r.invite.id}
              lecturer={r.lecturer}
              invite={r.invite}
              group={r.group}
              valid={r.valid}
              rank={r.rank}
              preferred={preferred.has(r.lecturer.id)}
              onAssign={onAssign}
              onCancelInvite={onCancelInvite}
              onAltDate={onAltDate}
              onRecord={onRecord}
              onClearAnswer={onClearAnswer}
              busy={busy}
              waDetails={waDetails}
            />
          ))}
        </section>
      ))}
    </div>
  );
}