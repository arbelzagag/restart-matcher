import { useSearch } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import FoldCard from "./FoldCard";
import SaveStatus from "./SaveStatus";

// ניהול הטיפול: היסטוריית הטיפול וסיכום השיחה, ומתחתיו ״מחיר ותשלום״ — אותו כרטיס מתקפל כמו בצד השני.
// סגור — רואים את העדכון האחרון (preview). ברירת המחדל לפי השלב: inquiry-stages.js.
export default function ContextPanel({ className, openOf, toggle, contact, preview, deal, saveState, cancel }) {
  // הגעה מ״תיעוד״ בלוח — האזור נפתח גם בהרצאה שהסתיימה.
  const wantsLog = !!useSearch({ strict: false })?.log;
  return (
    <aside aria-label="ניהול הטיפול ותשלום" className={cn("rise-anim min-w-0 space-y-3", className)} style={{ animationDelay: "0.12s" }}>
      <FoldCard
        id="treatment-heading"
        title="ניהול הטיפול"
        tone="text-primary"
        open={openOf("contact", wantsLog)}
        onToggle={() => toggle("contact", wantsLog)}
        status={<SaveStatus state={saveState} />}
        preview={preview}
      >
        {contact}
      </FoldCard>

      {deal}

      {cancel && <div className="px-1 pt-1">{cancel}</div>}
    </aside>
  );
}
