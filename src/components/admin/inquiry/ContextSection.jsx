import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// קבוצת מידע בפאנל ההקשר — כותרת צפופה עם מבטא מיתוג עדין, שנפתחת ונסגרת ידנית.
export default function ContextSection({ title, meta, status, icon: Icon, open, onToggle, children }) {
  return (
    <section className="border-t border-border/60 first:border-t-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="group flex w-full items-center gap-2 py-2.5 text-right"
      >
        <ChevronDown
          className={cn("h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200", !open && "-rotate-90")}
        />
        {Icon && <Icon className="h-3.5 w-3.5 shrink-0 text-primary/70" strokeWidth={2} />}
        <span className="text-[13px] font-bold text-foreground transition-colors group-hover:text-primary">{title}</span>
        {meta != null && meta !== "" && <span className="text-[12px] font-semibold text-muted-foreground">{meta}</span>}
        {status && <span className="ms-auto shrink-0">{status}</span>}
      </button>
      {open && <div className="pb-3.5">{children}</div>}
    </section>
  );
}