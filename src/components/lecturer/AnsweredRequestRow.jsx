import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { formatDateLong } from "@/lib/lecturer-format";
import ShowInCalendarButton from "@/components/lecturer/calendar/ShowInCalendarButton";
import { AltDateForm } from "@/components/lecturer/AltDateForm";
import RequestWhen from "@/components/lecturer/RequestWhen";

const STATES = {
  available: { title: "אני זמין", pill: "bg-[#e7f5ee] text-[#1a7f5a]" },
  alternative: { title: "מועד אחר", pill: "bg-[#fff3de] text-[#8a5a00]" },
  unavailable: { title: "לא זמין", pill: "bg-[#fdf1f0] text-[#a8322a]" },
  closed: { title: "השיבוץ נסגר", pill: "bg-[#EEF4F4] text-[#5d7378]" },
};

const OPTIONS = [
  ["available", "אני זמין", "disabled:bg-[#e7f5ee] disabled:text-[#1a7f5a]"],
  ["unavailable", "לא זמין", "disabled:bg-[#fdf1f0] disabled:text-[#a8322a]"],
];

const BTN =
  "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[#c7d8db] bg-white px-4 text-sm font-semibold text-[#25383D] transition-[background,box-shadow] duration-200 hover:bg-[#EEF4F4] active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ACC1] disabled:cursor-default disabled:border-transparent";

// פנייה שכבר נענתה — פרטי הזימון ואפשרות לשנות תשובה או להציע מועד אחר עד סגירת השיבוץ.
export function AnsweredRequestRow({ request, answer, onChange, onShowCalendar }) {
  const [showAlt, setShowAlt] = useState(false);
  const locked = request.locked || answer.answer === "closed";
  const s = STATES[locked ? "closed" : answer.answer] || STATES.available;
  const isAlt = answer.answer === "alternative";

  const submitAlt = async (payload) => {
    await onChange(payload);
    setShowAlt(false);
  };

  return (
    <div className="mb-3 rounded-xl border border-[#d5e2e4] bg-white px-5 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="min-w-0 flex-1">
          <h4 className="m-0 text-[17px] font-medium text-[#25383D]">{request.topic}</h4>
          {request.org && <p className="m-0 mt-0.5 text-sm text-[#7b8f93]">{request.org}</p>}
        </div>
        {(locked || !onChange) && <span className={`shrink-0 rounded-lg px-3 py-1 text-[13px] font-semibold ${s.pill}`}>{s.title}</span>}
        {request.date && onShowCalendar && <ShowInCalendarButton onClick={onShowCalendar} />}
        {!locked && onChange && (
          <div className="flex shrink-0 flex-wrap gap-2">
            {OPTIONS.map(([key, label, on]) => (
              <button key={key} onClick={() => onChange({ answer: key })} disabled={answer.answer === key} aria-pressed={answer.answer === key} className={`${BTN} ${answer.answer === key ? on : ""}`}>
                {label}
              </button>
            ))}
            <button onClick={() => setShowAlt((v) => !v)} aria-pressed={isAlt} className={`${BTN} ${isAlt ? "border-[#e8cfa4] bg-[#fff7e8] text-[#8a5a00]" : ""}`}>
              הצע מועד אחר
            </button>
          </div>
        )}
      </div>
      <RequestWhen date={request.date} time={request.time} location={request.location} className="mt-3" />
      {request.assignedToMe && !locked && (
        <p className="mt-2 text-sm text-[#5d7378]">שובצת להרצאה הזו. אם משהו השתנה — אפשר לעדכן, וניר יקבל הודעה ויחזור אליך.</p>
      )}
      {isAlt && (
        <p className="mt-3 rounded-[10px] bg-[#fff7e8] px-3 py-2 text-sm font-semibold text-[#8a5a00]">
          המועד שהצעת: {formatDateLong(answer.date)} · {answer.time}
          {answer.note ? <span className="mt-0.5 block font-normal">{answer.note}</span> : null}
        </p>
      )}
      <AnimatePresence initial={false}>
        {showAlt && !locked && (
          <div key="alt" className="mt-3">
            <AltDateForm onSubmit={submitAlt} onCancel={() => setShowAlt(false)} />
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AnsweredRequestRow;