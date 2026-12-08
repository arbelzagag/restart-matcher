import { MessageSquareQuote, NotebookPen } from "lucide-react";
import ContextSection from "./ContextSection";
import SaveStatus from "./SaveStatus";

// פאנל ניהול הטיפול: מידע משני בלבד — העסקה, הערות הלקוח וסיכום השיחה הפנימי.
// פרטי הלקוח, ההרצאה והעדפות המרצים נמצאים באזור העבודה המרכזי ואינם משוכפלים כאן.
export default function ContextPanel({ openOf, toggle, deal, clientNotes, notes, saveState, cancel }) {
  const isOpen = (key, extra) => openOf(key, extra);
  const head = (key, extra) => () => toggle(key, extra);

  return (
    <aside className="rise-anim space-y-3" style={{ animationDelay: "0.12s" }}>
      <div className="overflow-hidden rounded-xl border border-border bg-card px-4 pb-1">
        <h2 className="flex items-center gap-2 border-b border-border/60 pb-2 pt-3 text-[12.5px] font-bold text-primary">
          <span aria-hidden="true" className="h-3.5 w-0.5 rounded-full bg-primary" />
          ניהול הטיפול
        </h2>

        {deal}

        <ContextSection
          title="הערות הלקוח"
          icon={MessageSquareQuote}
          open={isOpen("clientNotes")}
          onToggle={head("clientNotes")}
        >
          {clientNotes}
        </ContextSection>

        <ContextSection
          title="סיכום שיחה פנימי"
          icon={NotebookPen}
          open={isOpen("notes")}
          onToggle={head("notes")}
          status={<SaveStatus state={saveState} />}
        >
          {notes}
        </ContextSection>
      </div>

      {cancel && <div className="px-1 pt-1">{cancel}</div>}
    </aside>
  );
}