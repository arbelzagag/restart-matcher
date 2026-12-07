import { MessageSquareQuote } from "lucide-react";

const AREA =
  "mt-1 w-full resize-y rounded-lg border border-border bg-background/60 px-2.5 py-2 text-[14px] leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus-visible:outline-none";

// הערות הלקוח מהטופס — שדה עריכה יחיד, קומפקטי, בתוך פאנל ההקשר.
export default function InquiryNotesBlock({ clientNotes, set }) {
  return (
    <label className="block">
      <span className="flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground">
        <MessageSquareQuote className="h-3.5 w-3.5" /> מה הלקוח ביקש להוסיף
      </span>
      <textarea
        rows={2}
        value={clientNotes}
        onChange={(e) => set("clientNotes", e.target.value)}
        placeholder="הערות שהגיעו מהלקוח"
        className={AREA}
      />
    </label>
  );
}