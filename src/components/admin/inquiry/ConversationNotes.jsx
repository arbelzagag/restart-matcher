import { NotebookPen } from "lucide-react";

// סיכום השיחה והמשך הטיפול — נשמר אוטומטית; מצב השמירה מוצג בכותרת הקבוצה.
export default function ConversationNotes({ notes, set }) {
  return (
    <label className="block">
      <span className="flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground">
        <NotebookPen className="h-3.5 w-3.5" /> מה סוכם ומה נשאר פתוח
      </span>
      <textarea
        rows={2}
        value={notes}
        onChange={(e) => set("notes", e.target.value)}
        placeholder="מה סוכם, מה נשאר פתוח, מתי חוזרים ללקוח"
        className="mt-1 w-full resize-y rounded-lg border border-border bg-background/60 px-2.5 py-2 text-[14px] leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus-visible:outline-none"
      />
    </label>
  );
}