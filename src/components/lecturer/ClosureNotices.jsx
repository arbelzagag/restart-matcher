import { AnimatePresence, motion } from "framer-motion";
import { BellOff, CalendarX, X } from "lucide-react";

// הודעות אישיות למרצה: הזימון נסגר (נבחר מרצה) או שההרצאה בוטלה.
export default function ClosureNotices({ notices, onDismiss }) {
  if (!notices.length) return null;
  return (
    <div className="mb-11 space-y-3">
      <AnimatePresence initial={false}>
        {notices.map((n) => {
          const Icon = n.kind === "lecture_cancelled" ? CalendarX : BellOff;
          return (
            <motion.div
              key={n.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="flex items-start gap-4 rounded-2xl border border-[#d5e2e4] bg-white px-5 py-4"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4F4] text-[#5d7378]">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-bold text-[#25383D]">{n.title}</p>
                <p className="mt-1 text-[15px] leading-relaxed text-[#5d7378]">{n.message}</p>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(n.id)}
                aria-label="סגירת ההודעה"
                className="rounded-lg p-1.5 text-[#5d7378] transition-colors hover:bg-[#EEF4F4]"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}