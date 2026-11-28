import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { formatDateLong, formatMoney } from "@/lib/lecturer-format";

// הרצאה קרובה ברצועה הצדדית — נפתחת לפרטים נוספים.
export function UpcomingRailItem({ lecture, open, onToggle }) {
  return (
    <div className="border-t border-white/[0.14]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full cursor-pointer py-4 text-start transition-colors duration-200 hover:bg-white/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4dd0e1]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <em className="block text-[13px] font-semibold not-italic text-[#4dd0e1]">{formatDateLong(lecture.date)}</em>
            <h5 className="mt-1.5 text-[17px] font-medium leading-snug text-white">{lecture.topic}</h5>
            <p className="mt-1.5 text-sm text-[#b8d0d4]">
              {lecture.time} · {lecture.location} · {lecture.participants} משתתפים
            </p>
          </div>
          <ChevronDown
            className={`mt-1 h-4 w-4 shrink-0 text-[#b8d0d4] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          />
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="pb-4 text-sm text-[#b8d0d4]">
              <p>{lecture.org}</p>
              <p className="mt-1 text-white">
                התגמול שלך: <span className="font-semibold text-[#4dd0e1]">{formatMoney(lecture.fee)}</span>
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default UpcomingRailItem;