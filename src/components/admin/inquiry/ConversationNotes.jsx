import { NotebookPen } from "lucide-react";
import SaveStatus from "./SaveStatus";

// סיכום שיחה והמשך טיפול של ניר — באותו עיצוב כמו בהערות.
export default function ConversationNotes({ notes, set, saveState }) {
  return (
    <label className="block rounded-2xl border border-border border-s-4 border-s-primary bg-card p-4 transition-shadow focus-within:shadow-[0_0_0_3px_hsl(var(--accent))]">
      <span className="flex items-center gap-2 text-[14px] font-bold text-foreground">
        <NotebookPen className="h-4 w-4 text-primary" /> סיכום שיחה והמשך טיפול
        <span className="ms-auto"><SaveStatus state={saveState} /></span>
      </span>
      <textarea
        rows={3}
        value={notes}
        onChange={(e) => set("notes", e.target.value)}
        placeholder="מה סוכם, מה נשאר פתוח, מתי חוזרים ללקוח"
        className="mt-2 w-full resize-y rounded-xl border border-transparent bg-transparent p-0 text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus-visible:outline-none"
      />
    </label>
  );
}