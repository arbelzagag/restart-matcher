import { MessageSquareQuote } from "lucide-react";
import SaveStatus from "./SaveStatus";

const AREA =
  "mt-2 w-full resize-y rounded-xl border border-transparent bg-transparent p-0 text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus-visible:outline-none";

// הערות הלקוח מהטופס + סיכום שיחה והמשך טיפול של ניר — שני כרטיסים מובחנים.
export default function InquiryNotesBlock({ clientNotes, set, saveState }) {
  return (
    <section>
      <h2 className="border-b border-border/70 pb-1 text-[13px] font-bold uppercase tracking-[0.14em] text-muted-foreground">הערות</h2>
      <div className="mt-4">
        <label className="block rounded-2xl border border-chart-4/40 border-s-4 border-s-chart-4 bg-card p-4 shadow-sm transition-shadow focus-within:shadow-[0_0_0_3px_hsl(var(--accent))]">
          <span className="flex items-center gap-2 text-[15px] font-bold text-foreground">
            <MessageSquareQuote className="h-5 w-5 text-chart-4" /> הערות הלקוח
            <span className="ms-auto"><SaveStatus state={saveState} /></span>
          </span>
          <textarea rows={3} value={clientNotes} onChange={(e) => set("clientNotes", e.target.value)} placeholder="מה הלקוח ביקש להוסיף" className={AREA} />
        </label>
      </div>
    </section>
  );
}