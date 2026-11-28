import { motion } from "framer-motion";
import { Check, CalendarClock, Minus } from "lucide-react";
import { formatDateLong } from "@/lib/lecturer-format";

const STATES = {
  available: { title: "ענית שאתה זמין", icon: Check, cls: "bg-emerald-100 text-emerald-700" },
  alternative: { title: "הצעת מועד אחר", icon: CalendarClock, cls: "bg-amber-100 text-amber-800" },
  unavailable: { title: "ענית שאינך זמין", icon: Minus, cls: "bg-muted-foreground/15 text-muted-foreground" },
};

// פנייה שכבר נענתה — שורה שקטה עם אפשרות לשנות תשובה.
export function AnsweredRequestRow({ request, answer, onUndo }) {
  const s = STATES[answer.answer] || STATES.available;
  const Icon = s.icon;

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-secondary px-5 py-4 sm:flex-row sm:items-center sm:gap-4 md:px-6 md:py-5">
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <motion.span
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 22 }}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full md:h-10 md:w-10 ${s.cls}`}
        >
          <Icon className="h-[18px] w-[18px]" />
        </motion.span>
        <div className="min-w-0">
          <div className="text-[17px] font-medium text-foreground">{s.title}</div>
          <div className="mt-1 text-sm text-muted-foreground">
            {request.topic} · {request.org} · {formatDateLong(request.date)}
          </div>
          {answer.answer === "alternative" && (
            <div className="mt-2 inline-block rounded-full bg-amber-100 px-3 py-1 text-sm text-amber-800">
              המועד שהצעת: {formatDateLong(answer.date)} · {answer.time}
            </div>
          )}
          {answer.note ? <p className="mt-2 text-sm text-muted-foreground">{answer.note}</p> : null}
        </div>
      </div>
      <button onClick={onUndo} className="h-11 shrink-0 self-start text-sm font-medium text-accent-foreground hover:underline sm:self-center">
        שנה תשובה
      </button>
    </div>
  );
}

export default AnsweredRequestRow;