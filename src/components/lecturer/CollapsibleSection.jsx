import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// חלק שקט בעמוד: שורה אחת עם שם ומספר, ולחיצה פותחת את הרשימה. summary — מה יש בפנים, כשהוא סגור.
export default function CollapsibleSection({ id, title, count, summary, open, onToggle, children }) {
  return (
    <section id={id} className="mt-6 scroll-mt-20">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-2 rounded-md py-1 text-start">
        <h2 className="m-0 shrink-0 text-[15px] font-semibold text-foreground">{title}</h2>
        <span className="shrink-0 text-[13.5px] tabular-nums text-muted-foreground">{count}</span>
        {!open && summary && <span className="min-w-0 truncate text-[13.5px] text-muted-foreground">· {summary}</span>}
        <span className="ms-auto flex shrink-0 items-center gap-1 text-[13px] text-muted-foreground">
          {open ? "הסתר" : "הצג"}
          <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: "easeOut" }} className="overflow-hidden pt-3">
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
