import { cn } from "@/lib/utils";
import { responseGroupOf } from "@/lib/response-groups";
import ResponseRow from "./ResponseRow";

// בקשות הזמינות כספר מצב אחד: זמין · ממתין לתשובה · הציע מועד חלופי · לא זמין.
// כל מרצה מופיע פעם אחת; הצעת מועד חלופי אינה אישור למועד המקורי. השיבוץ עצמו מתבצע באזור השיבוץ.
const GROUPS = [
  { key: "approved", title: "זמין", dot: "bg-[hsl(144_56%_34%)]", text: "text-[hsl(144_56%_28%)]", count: "bg-[hsl(144_45%_92%)] text-[hsl(144_56%_28%)]" },
  { key: "pending", title: "ממתין לתשובה", dot: "bg-[hsl(12_52%_46%)]", text: "text-[hsl(12_52%_40%)]", count: "bg-[hsl(14_60%_94%)] text-[hsl(12_52%_40%)]" },
  { key: "alt", title: "הציע מועד חלופי", dot: "bg-board-sales", text: "text-board-sales", count: "bg-board-sales-soft text-board-sales" },
  { key: "declined", title: "לא זמין", dot: "bg-muted-foreground/40", text: "text-muted-foreground", count: "bg-muted text-muted-foreground" },
];

export default function LecturerResponses({ rows, preferred, onCancelInvite, onAltDate, busy, waDetails }) {
  if (!rows.length) return null;
  return (
    <div className="space-y-2.5">
      {GROUPS.map((g) => {
        const items = rows.filter((r) => responseGroupOf(r.invite) === g.key);
        if (!items.length) return null;
        return (
          <div key={g.key} className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className={cn("h-1.5 w-1.5 rounded-full", g.dot)} />
              <h3 className={cn("text-[12.5px] font-bold", g.text)}>{g.title}</h3>
              <span className={cn("rounded-full px-1.5 text-[11px] font-bold", g.count)}>{items.length}</span>
            </div>
            {items.map((r) => (
              <ResponseRow
                key={r.invite.id}
                lecturer={r.lecturer}
                invite={r.invite}
                preferred={preferred.has(r.lecturer.id)}
                onCancelInvite={onCancelInvite}
                onAltDate={onAltDate}
                busy={busy}
                waDetails={waDetails}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}