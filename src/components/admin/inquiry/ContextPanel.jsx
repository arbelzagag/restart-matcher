import { useSearch } from "@tanstack/react-router";
import { MessagesSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import ContextSection from "./ContextSection";
import SaveStatus from "./SaveStatus";

const CARD = "rounded-2xl border border-border bg-card px-4 shadow-[0_4px_18px_rgba(16,24,58,0.05)]";

// ניהול הטיפול: קשר עם הלקוח (מצב נוכחי, פעילות אחרונה, היסטוריה וסיכום שיחה), ואחריו מחיר ותנאי ההזמנה.
// הכותרת בתוך הכרטיס, כמו בשאר הטורים, כך ששלושת הטורים מתחילים באותו קו. בהרצאה שהתקיימה הקבוצות מכווצות כברירת מחדל.
export default function ContextPanel({ className, openOf, toggle, contact, deal, saveState, cancel, completed }) {
  // הגעה מ״תיעוד״ בלוח — האזור נפתח גם בהרצאה שהסתיימה.
  const wantsLog = !!useSearch({ strict: false })?.log;
  // deal — כרטיס ״מחיר ותשלום״, קבוע מתחת לניהול הטיפול בכל השלבים.
  return (
    <aside aria-labelledby="treatment-heading" className={cn("rise-anim min-w-0 space-y-3", className)} style={{ animationDelay: "0.12s" }}>
      <div className={cn(CARD, "pt-3")}>
        <h2 id="treatment-heading" className="pb-1 text-[15px] font-bold text-primary">ניהול הטיפול</h2>
        <ContextSection
          title="קשר עם הלקוח"
          icon={MessagesSquare}
          open={openOf("contact", !completed || wantsLog)}
          onToggle={() => toggle("contact", !completed || wantsLog)}
          status={<SaveStatus state={saveState} />}
        >
          {contact}
        </ContextSection>
      </div>

      {deal}

      {cancel && <div className="px-1 pt-1">{cancel}</div>}
    </aside>
  );
}