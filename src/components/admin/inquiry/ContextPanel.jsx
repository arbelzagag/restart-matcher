import ContextSection from "./ContextSection";
import SaveStatus from "./SaveStatus";

// פאנל ההקשר: מידע משני בלבד — העסקה, הערות הלקוח וסיכום השיחה הפנימי.
// פרטי הלקוח, ההרצאה והעדפות המרצים נמצאים באזור העבודה המרכזי ואינם משוכפלים כאן.
export default function ContextPanel({ openOf, toggle, deal, clientNotes, notes, saveState, cancel }) {
  const isOpen = (key, extra) => openOf(key, extra);
  const head = (key, extra) => () => toggle(key, extra);

  return (
    <aside className="rise-anim space-y-3" style={{ animationDelay: "0.12s" }}>
      <div className="rounded-xl border border-border bg-card px-4 py-1">
        {deal}

        <ContextSection title="הערות הלקוח" open={isOpen("clientNotes")} onToggle={head("clientNotes")}>
          {clientNotes}
        </ContextSection>

        <ContextSection
          title="סיכום שיחה פנימי"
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