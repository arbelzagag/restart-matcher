import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { CalendarDays, CalendarPlus, MapPin, Users } from "lucide-react";
import { formatDateLong, formatMoney, daysFromToday, relativeLabel } from "@/lib/lecturer-format";
import { AltDateForm } from "@/components/lecturer/AltDateForm";

const BTN = "inline-flex h-[52px] items-center justify-center gap-2 rounded-xl px-7 text-base font-medium transition active:scale-[0.98] md:h-12";

// כרטיס פנייה שממתינה לתשובה. primary = הפנייה הקרובה ביותר (הפעולה הבולטת היחידה במסך).
export function AvailabilityRequestCard({ request, primary, onRespond }) {
  const [showAlt, setShowAlt] = useState(false);
  const days = daysFromToday(request.date);
  const soon = days !== null && days <= 3;

  return (
    <div className="rounded-[20px] bg-card p-5 shadow-[0_1px_2px_rgba(18,48,58,0.04),0_8px_24px_rgba(18,48,58,0.05)] md:p-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-8">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-[13px] font-medium ${soon ? "bg-amber-100 text-amber-800" : "bg-accent text-accent-foreground"}`}>
              {relativeLabel(days)}
            </span>
            <span className="text-[15px] text-muted-foreground">{request.org}</span>
          </div>
          <h3 className="mt-4 text-[22px] font-semibold leading-tight text-foreground md:text-[26px]">{request.topic}</h3>
          <p className="mt-4 flex items-center gap-2 text-[17px] font-medium text-foreground md:text-lg">
            <CalendarDays className="h-5 w-5 shrink-0 text-muted-foreground" />
            {formatDateLong(request.date)} · {request.time}
          </p>
          <div className="mt-2 flex flex-col gap-2 text-[15px] text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-6">
            <span className="inline-flex items-center gap-2"><MapPin className="h-[18px] w-[18px]" /> {request.location}</span>
            <span className="inline-flex items-center gap-2"><Users className="h-[18px] w-[18px]" /> {request.participants} משתתפים</span>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-accent px-4 py-3 md:block md:shrink-0 md:bg-transparent md:p-0 md:text-end">
          <div className="text-[13px] text-muted-foreground">התגמול שלך</div>
          <div className="text-[22px] font-semibold text-accent-foreground md:mt-1 md:text-4xl">{formatMoney(request.fee)}</div>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {showAlt ? (
          <AltDateForm key="alt" onSubmit={onRespond} onCancel={() => setShowAlt(false)} />
        ) : (
          <div key="actions" className="mt-6 grid grid-cols-2 gap-3 md:mt-8 md:flex md:flex-wrap md:items-center">
            <button
              onClick={() => onRespond({ answer: "available" })}
              className={`${BTN} col-span-2 ${primary ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-accent text-accent-foreground hover:bg-accent/70"}`}
            >
              אני זמין
            </button>
            <button onClick={() => onRespond({ answer: "unavailable" })} className={`${BTN} bg-secondary text-foreground hover:bg-secondary/70 md:px-6`}>
              לא זמין
            </button>
            <button
              onClick={() => setShowAlt(true)}
              className={`${BTN} bg-secondary text-accent-foreground hover:bg-secondary/70 md:bg-transparent md:px-3 md:hover:bg-transparent md:hover:underline`}
            >
              <CalendarPlus className="h-4 w-4" /> מועד אחר
            </button>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AvailabilityRequestCard;