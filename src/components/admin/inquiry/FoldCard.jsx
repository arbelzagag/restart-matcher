import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export const SIDE_CARD = "rounded-2xl border border-border/70 bg-card shadow-[0_4px_18px_rgba(16,24,58,0.05)]";
export const FOLD_HEAD = "flex items-center gap-2 px-4 pb-1.5 pt-3";

// כותרת מתקפלת — אותה כותרת בכל כרטיסי הצד בדף הפנייה: חץ, שם בצבע האזור, ולחיצה על כל השורה פותחת וסוגרת.
export function FoldTitle({ id, tone, open, onToggle, className, children, title }) {
  return (
    <h2 id={id} className={cn("min-w-0 flex-1", className)}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1 rounded-sm text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
        <ChevronDown aria-hidden="true" className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200", !open && "-rotate-90")} />
        <span className={cn("truncate text-[15px] font-bold", tone)}>{title}</span>
        {children}
      </button>
    </h2>
  );
}

// מה שנשאר גלוי כשהכרטיס סגור: { key, label, value }. ערך ריק לא מוצג; כשאין כלום — empty.
export function FoldPreview({ items = [], empty = "עדיין לא מולאו פרטים" }) {
  const shown = items.filter((i) => i && String(i.value ?? "").trim());
  if (!shown.length) return <p className="pb-3 pe-4 ps-10 text-[12.5px] text-muted-foreground">{empty}</p>;
  return (
    <dl className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pb-3 pe-4 ps-10 text-[12.5px] leading-snug">
      {shown.map((i) => (
        <div key={i.key} className="flex min-w-0 max-w-full items-baseline gap-1">
          <dt className="shrink-0 text-muted-foreground">{i.label}:</dt>
          <dd className="truncate font-semibold text-foreground" title={String(i.value)}>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// כרטיס שלם: כותרת מתקפלת, תצוגה מקדימה כשסגור ותוכן כשפתוח. badge — ליד השם; status — בקצה השורה.
// keep — התוכן מוסתר ולא נמחק בסגירה, כדי שעריכה שהתחילה בו תישאר כמו שהיא.
export default function FoldCard({ id, title, tone, open, onToggle, badge, status, preview, keep = false, className, children }) {
  return (
    <section aria-labelledby={id} className={cn(SIDE_CARD, className)}>
      <div className={FOLD_HEAD}>
        <FoldTitle id={id} tone={tone} open={open} onToggle={onToggle} title={title}>{badge}</FoldTitle>
        {status}
      </div>
      {(open || keep) && <div hidden={!open} className="px-4 pb-3">{children}</div>}
      {!open && preview}
    </section>
  );
}
