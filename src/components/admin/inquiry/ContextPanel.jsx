import { History as HistoryIcon, MessageSquareQuote, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import ContextSection from "./ContextSection";
import SaveStatus from "./SaveStatus";

const CARD = "rounded-xl border border-border bg-card px-4";

// ניהול הטיפול, לפי סדר העבודה: מצב מול הלקוח ופעולות פנייה, היסטוריית הטיפול,
// מחיר ותנאי ההזמנה והערות מהלקוח. הכותרת עצמה נמצאת בשורת הכותרות המשותפת של מרחב העבודה.
// כל קבוצה נפתחת ונסגרת ידנית; מצב הלקוח וההיסטוריה פתוחים כברירת מחדל בכל שלב.
export default function ContextPanel({ className, openOf, toggle, customer, history, deal, clientNotes, saveState, cancel }) {
  return (
    <aside aria-labelledby="treatment-heading" className={cn("rise-anim min-w-0 space-y-3", className)} style={{ animationDelay: "0.12s" }}>
      {customer && (
        <div className={CARD}>
          <ContextSection title="מצב מול הלקוח" icon={UserRound} open={openOf("customer", true)} onToggle={() => toggle("customer", true)}>
            {customer}
          </ContextSection>
        </div>
      )}

      <div className={CARD}>
        <ContextSection
          title="היסטוריית טיפול"
          icon={HistoryIcon}
          open={openOf("notes", true)}
          onToggle={() => toggle("notes", true)}
          status={<SaveStatus state={saveState} />}
        >
          {history}
        </ContextSection>
      </div>

      <div className={CARD}>{deal}</div>

      <div className={CARD}>
        <ContextSection title="הערות מהלקוח" icon={MessageSquareQuote} open={openOf("clientNotes")} onToggle={() => toggle("clientNotes")}>
          {clientNotes}
        </ContextSection>
      </div>

      {cancel && <div className="px-1 pt-1">{cancel}</div>}
    </aside>
  );
}