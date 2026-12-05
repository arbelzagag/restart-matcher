const AREA =
  "w-full resize-none border-0 border-b border-border bg-transparent px-0 py-2 text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus-visible:outline-none";

// הערות הלקוח מהטופס + סיכום שיחה והמשך טיפול של ניר.
export default function InquiryNotesBlock({ clientNotes, notes, set }) {
  return (
    <section className="space-y-6">
      <h2 className="text-[13px] font-bold uppercase tracking-[0.14em] text-muted-foreground">הערות</h2>
      <label className="block">
        <span className="text-[14px] font-semibold text-foreground">הערות הלקוח</span>
        <textarea rows={2} value={clientNotes} onChange={(e) => set("clientNotes", e.target.value)} placeholder="מה הלקוח ביקש להוסיף" className={AREA} />
      </label>
      <label className="block">
        <span className="text-[14px] font-semibold text-foreground">סיכום שיחה והמשך טיפול</span>
        <textarea rows={4} value={notes} onChange={(e) => set("notes", e.target.value)} placeholder="מה סוכם, מה נשאר פתוח, מתי חוזרים ללקוח" className={AREA} />
      </label>
    </section>
  );
}