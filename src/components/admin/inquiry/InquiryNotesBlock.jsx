import { MessageSquareQuote, NotebookPen } from "lucide-react";

const AREA =
  "mt-2 w-full resize-y rounded-xl border border-transparent bg-transparent p-0 text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus-visible:outline-none";

// הערות הלקוח מהטופס + סיכום שיחה והמשך טיפול של ניר — שני כרטיסים מובחנים.
export default function InquiryNotesBlock({ clientNotes, notes, set }) {
  return (
    <section>
      <h2 className="border-b border-border/70 pb-1 text-[13px] font-bold uppercase tracking-[0.14em] text-muted-foreground">הערות</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="block rounded-2xl border border-chart-4/40 border-s-4 border-s-chart-4 bg-card p-4 shadow-sm transition-shadow focus-within:shadow-[0_0_0_3px_hsl(var(--accent))]">
          <span className="flex items-center gap-2 text-[15px] font-bold text-foreground">
            <MessageSquareQuote className="h-5 w-5 text-chart-4" /> הערות הלקוח
          </span>
          <textarea rows={3} value={clientNotes} onChange={(e) => set("clientNotes", e.target.value)} placeholder="מה הלקוח ביקש להוסיף" className={AREA} />
        </label>
        <label className="block rounded-2xl border border-border border-s-4 border-s-primary bg-card p-4 transition-shadow focus-within:shadow-[0_0_0_3px_hsl(var(--accent))]">
          <span className="flex items-center gap-2 text-[14px] font-bold text-foreground">
            <NotebookPen className="h-4 w-4 text-primary" /> סיכום שיחה והמשך טיפול
          </span>
          <textarea rows={3} value={notes} onChange={(e) => set("notes", e.target.value)} placeholder="מה סוכם, מה נשאר פתוח, מתי חוזרים ללקוח" className={AREA} />
        </label>
      </div>
    </section>
  );
}