import { cn } from "@/lib/utils";

const TONES = {
  sales: { text: "text-board-sales", bar: "bg-board-sales" },
  match: { text: "text-board-match", bar: "bg-board-match" },
  ops: { text: "text-board-ops", bar: "bg-board-ops" },
  primary: { text: "text-primary", bar: "bg-primary" },
};

// כותרת אזור במרחב העבודה — אותה טיפוגרפיה בכל האזורים ובשתי העמודות, על אותו קו בסיס.
// הצבע לפי משפחת האזור; action — קישור משני קומפקטי בצד השני של השורה.
export default function WorkspaceHeading({ id, tone = "sales", action, className, children }) {
  const t = TONES[tone] || TONES.sales;
  return (
    <div className={cn("flex min-h-[1.75rem] items-center justify-between gap-3", className)}>
      <h2 id={id} className={cn("flex items-center gap-2 px-0.5 text-[18px] font-bold leading-tight tracking-tight", t.text)}>
        <span aria-hidden="true" className={cn("h-4 w-[3px] shrink-0 rounded-full", t.bar)} />
        {children}
      </h2>
      {action || null}
    </div>
  );
}