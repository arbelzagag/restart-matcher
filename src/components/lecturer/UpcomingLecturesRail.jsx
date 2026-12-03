import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { UpcomingRailItem } from "@/components/lecturer/UpcomingRailItem";

// היום בירושלים כ-YYYY-MM-DD, ותאריך בעוד n ימים.
function jerusalemDay(offset = 0) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

export function UpcomingLecturesRail({ lectures }) {
  const [open, setOpen] = useState(true);
  const from = jerusalemDay(0);
  const to = jerusalemDay(7);
  const week = lectures
    .filter((l) => l.date && l.date.slice(0, 10) >= from && l.date.slice(0, 10) <= to)
    .sort((a, b) => `${a.date}${a.time || ""}`.localeCompare(`${b.date}${b.time || ""}`));

  return (
    <section className="rounded-2xl border border-[#d5e2e4] bg-white p-5 md:p-6">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 text-right"
      >
        <CalendarDays className="h-5 w-5 text-[#00808f]" />
        <h2 className="m-0 text-[20px] font-bold text-[#25383D]">הרצאות ב7 ימים הקרובים</h2>
        <span className="rounded-full bg-[#e0f4f7] px-2.5 py-0.5 text-[13px] font-semibold text-[#00808f]">{week.length}</span>
        <span className="mr-auto flex items-center gap-1 text-[13px] text-[#5d7378]">
          {open ? "הסתר" : "הצג"}
          <ChevronDown className={cn("h-4 w-4 transition-transform duration-300", open && "rotate-180")} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="mt-4 space-y-2.5">
              {week.length === 0 ? (
                <p className="rounded-xl bg-[#f4f9f9] px-4 py-6 text-center text-[15px] text-[#5d7378]">
                  אין הרצאות בשבעת הימים הקרובים
                </p>
              ) : (
                week.map((l) => <UpcomingRailItem key={l.id} lecture={l} />)
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default UpcomingLecturesRail;