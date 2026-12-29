import { useState } from "react";
import { Undo2 } from "lucide-react";

const when = (at) => (at ? new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(at)) : "");
const FIRST = 8;

// יומן השינויים של המסך: מי שינה, מה ומתי, והחזרה בלחיצה.
export default function ValueHistory({ history, busyId, onUndo }) {
  const [all, setAll] = useState(false);
  const rows = all ? history : history.slice(0, FIRST);
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-[18px] font-bold text-foreground">יומן שינויים</h2>
        <p className="mt-0.5 text-[13.5px] text-muted-foreground">כל שינוי במסך הזה נרשם כאן. ״החזרה״ מבטלת אותו.</p>
      </div>
      <div className="rounded-xl border border-border bg-card">
        {!rows.length && <p className="p-4 text-[14px] text-muted-foreground">עוד לא היו שינויים.</p>}
        <ul className="divide-y divide-border">
          {rows.map((h) => (
            <li key={h.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className={`text-[15px] ${h.undone ? "text-muted-foreground line-through" : "text-foreground"}`}>{h.summary}</p>
                <p className="text-[13px] text-muted-foreground">{[h.who, when(h.at)].filter(Boolean).join(" · ")}</p>
              </div>
              {h.undone ? <span className="shrink-0 text-[13px] text-muted-foreground">הוחזר</span> : (
                <button type="button" disabled={!!busyId} onClick={() => onUndo(h)} aria-label={`החזרה: ${h.summary}`} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 text-[14px] font-semibold hover:bg-muted disabled:opacity-50">
                  <Undo2 className="h-4 w-4" /> {busyId === h.id ? "מחזיר…" : "החזרה"}
                </button>
              )}
            </li>
          ))}
        </ul>
        {!all && history.length > FIRST && (
          <button type="button" onClick={() => setAll(true)} className="w-full border-t border-border px-4 py-3 text-[14px] font-semibold text-primary">כל השינויים האחרונים ({history.length})</button>
        )}
      </div>
    </section>
  );
}
