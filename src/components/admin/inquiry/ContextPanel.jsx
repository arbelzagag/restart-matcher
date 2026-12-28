import { MessagesSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import ContextSection from "./ContextSection";
import SaveStatus from "./SaveStatus";

const CARD = "rounded-2xl border border-border bg-card px-4 shadow-[0_4px_18px_rgba(16,24,58,0.05)]";

// ניהול הטיפול: קשר עם הלקוח (מצב נוכחי, פעילות אחרונה, היסטוריה וסיכום שיחה), ואחריו מחיר ותנאי ההזמנה.
// הכותרת עצמה בשורת הכותרות המשותפת. בהרצאה שהתקיימה הקבוצות מכווצות כברירת מחדל.
export default function ContextPanel({ className, openOf, toggle, contact, deal, saveState, cancel, completed }) {
  // deal — מחיר ותנאי ההזמנה: עבר לטור הימני (מחיר ותשלום); נשאר כאן כאפשרות בלבד.
  return (
    <aside aria-labelledby="treatment-heading" className={cn("rise-anim min-w-0 space-y-3", className)} style={{ animationDelay: "0.12s" }}>
      <div className={CARD}>
        <ContextSection
          title="קשר עם הלקוח"
          icon={MessagesSquare}
          open={openOf("contact", !completed)}
          onToggle={() => toggle("contact", !completed)}
          status={<SaveStatus state={saveState} />}
        >
          {contact}
        </ContextSection>
      </div>

      {deal && <div className={CARD}>{deal}</div>}

      {cancel && <div className="px-1 pt-1">{cancel}</div>}
    </aside>
  );
}