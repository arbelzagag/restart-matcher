import { formatDateLong } from "@/lib/lecturer-format";
import ShowInCalendarButton from "@/components/lecturer/calendar/ShowInCalendarButton";

const STATES = {
  available: { title: "אני זמין", pill: "bg-[#e7f5ee] text-[#1a7f5a]" },
  alternative: { title: "מועד אחר", pill: "bg-[#fff3de] text-[#8a5a00]" },
  unavailable: { title: "לא זמין", pill: "bg-[#fdf1f0] text-[#a8322a]" },
  closed: { title: "השיבוץ נסגר", pill: "bg-[#EEF4F4] text-[#5d7378]" },
};

const BTN =
  "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[#c7d8db] bg-white px-4 text-sm font-semibold text-[#25383D] transition-[background,box-shadow] duration-200 hover:bg-[#EEF4F4] active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ACC1]";

// פנייה שכבר נענתה — שורה שקטה עם אפשרות לשנות תשובה.
export function AnsweredRequestRow({ request, answer, onChange, onShowCalendar }) {
  const locked = request.locked || answer.answer === "closed";
  const s = STATES[locked ? "closed" : answer.answer] || STATES.available;

  return (
    <div className="mb-3 rounded-xl border border-[#d5e2e4] bg-white px-5 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <h4 className="m-0 min-w-0 flex-1 text-[17px] font-medium text-[#25383D]">{request.topic}</h4>
        <span className="text-sm text-[#5d7378]">
          {request.org}{request.date ? ` · ${formatDateLong(request.date)}` : ""}
        </span>
        {(locked || !onChange) && <span className={`shrink-0 rounded-lg px-3 py-1 text-[13px] font-semibold ${s.pill}`}>{s.title}</span>}
        {request.date && onShowCalendar && <ShowInCalendarButton onClick={onShowCalendar} />}
        {!locked && onChange && (
          <div className="flex shrink-0 gap-2">
            {[["available", "אני זמין"], ["unavailable", "לא זמין"]].map(([key, label]) => (
              <button key={key} onClick={() => onChange({ answer: key })} disabled={answer.answer === key} aria-pressed={answer.answer === key}
                className={`${BTN} disabled:cursor-default disabled:border-transparent ${answer.answer === key ? (key === "available" ? "disabled:bg-[#e7f5ee] disabled:text-[#1a7f5a]" : "disabled:bg-[#fdf1f0] disabled:text-[#a8322a]") : ""}`}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {request.assignedToMe && !locked && (
        <p className="mt-2 text-sm text-[#5d7378]">שובצת להרצאה הזו. אם משהו השתנה — אפשר לעדכן, וניר יקבל הודעה ויחזור אליך.</p>
      )}
      {answer.answer === "alternative" && (
        <p className="mt-2 text-sm text-[#5d7378]">
          המועד שהצעת: {formatDateLong(answer.date)} · {answer.time}
        </p>
      )}
      {answer.note ? <p className="mt-1 text-sm text-[#5d7378]">{answer.note}</p> : null}
    </div>
  );
}

export default AnsweredRequestRow;