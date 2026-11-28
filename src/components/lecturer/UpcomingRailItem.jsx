import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Clock, Users } from "lucide-react";
import { dayOfMonth, monthShort, formatMoney } from "@/lib/lecturer-format";

// שורת הרצאה קרובה בעמודה הצדדית — נפתחת לפרטים.
export function UpcomingRailItem({ lecture, open, onToggle }) {
  return (
    <div className={`rounded-[14px] transition-colors ${open ? "bg-secondary" : "hover:bg-secondary"}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-h-[72px] w-full items-center gap-3 px-3 text-start">
        <span className="flex w-14 shrink-0 flex-col items-center">
          <span className="text-[28px] font-semibold leading-none text-accent-foreground">{dayOfMonth(lecture.date) ?? "—"}</span>
          <span className="mt-1 text-[13px] text-muted-foreground">{monthShort(lecture.date)}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-medium text-foreground">{lecture.topic}</span>
          <span className="mt-0.5 block truncate text-sm text-muted-foreground">{lecture.org} · {lecture.location}</span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            <div className="space-y-2 px-4 pb-4 pt-1 text-sm text-muted-foreground">
              <p className="flex items-center gap-2"><Clock className="h-4 w-4" /> {lecture.time}</p>
              <p className="flex items-center gap-2"><Users className="h-4 w-4" /> {lecture.participants} משתתפים</p>
              <p className="pt-1 text-foreground">התגמול שלך: <span className="text-lg font-semibold text-accent-foreground">{formatMoney(lecture.fee)}</span></p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default UpcomingRailItem;