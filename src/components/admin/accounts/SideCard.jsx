// כרטיס בכרטיס הלקוח: כותרת, פעולה קטנה בקצה, ותוכן.
import { Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

export const EditIcon = ({ label, onClick }) => (
  <button type="button" onClick={onClick} title={label} aria-label={label} className="-me-2 grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
    <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
  </button>
);

export default function SideCard({ id, title, action, className, bodyClass = "px-4 pb-4 md:px-5", children }) {
  return (
    <section aria-labelledby={id} className={cn("overflow-hidden rounded-xl border border-border bg-card", className)}>
      <div className="flex min-h-12 items-center justify-between gap-2 px-4 pt-1.5 md:px-5">
        <h2 id={id} className="text-[15px] font-bold text-foreground">{title}</h2>
        {action}
      </div>
      <div className={bodyClass}>{children}</div>
    </section>
  );
}
