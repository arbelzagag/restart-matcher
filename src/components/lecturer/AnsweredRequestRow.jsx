import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { formatDateLong } from "@/lib/lecturer-format";
import ShowInCalendarButton from "@/components/lecturer/calendar/ShowInCalendarButton";
import LectureOpenable from "@/components/lecturer/LectureOpenable";
import { ChevronLeft } from "lucide-react";
import { useLectureDetails } from "@/lib/lecture-details-context";
import { AltDateForm } from "@/components/lecturer/AltDateForm";
import LectureCardHead from "@/components/lecturer/LectureCardHead";
import LectureCardFacts from "@/components/lecturer/LectureCardFacts";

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
  const openLecture = useLectureDetails();
  const locked = request.locked || answer.answer === "closed";
  const s = STATES[locked ? "closed" : answer.answer] || STATES.available;
  const isAlt = answer.answer === "alternative";
  // לחיצה על הכרטיס פותחת את פרטי ההרצאה המלאים — חוץ מכפתורי התשובה, ״הצג בלוח״ וטופס המועד החלופי.
  const onOpen = openLecture && request.opportunityId ? () => openLecture(request.opportunityId, request) : null;

  const submitAlt = async (payload) => {
    await onChange(payload);
    setShowAlt(false);
  };

  return (
    <LectureOpenable onOpen={onOpen} hasActions className="relative mb-3 rounded-xl border border-[#d5e2e4] bg-white px-5 py-4">
      {/* החץ שמסמן שהכרטיס נפתח: במסך רחב — בסוף השורה, אחרי הכפתורים; במובייל — בפינה העליונה (כדי שלא יישאר לבד בשורה). */}
      {onOpen && <ChevronLeft className="absolute left-4 top-[18px] h-4 w-4 text-[#7b8f93] sm:hidden" aria-hidden />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <div className={`min-w-0 flex-1 ${onOpen ? "max-sm:pe-6" : ""}`}>
          <LectureCardHead item={request} onOpen={onOpen} />
        </div>
        {(locked || !onChange) && <span className={`shrink-0 rounded-lg px-3 py-1 text-[13px] font-semibold ${s.pill}`}>{s.title}</span>}
        {/* ״הצג בלוח״ בתוך שורה — במובייל הוא לא נמתח לכל הרוחב. */}
        {request.date && onShowCalendar && (
          <div className="flex shrink-0" data-no-open>
            <ShowInCalendarButton onClick={onShowCalendar} />
          </div>
        )}
        {/* שורת כפתורי התשובה — לחיצה בה (גם ברווח בין הכפתורים) לא פותחת את פרטי ההרצאה. */}
        {!locked && onChange && (
          <div className="flex shrink-0 flex-wrap gap-2" data-no-open>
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
        {onOpen && <ChevronLeft className="hidden h-4 w-4 shrink-0 text-[#7b8f93] sm:block" aria-hidden />}
      </div>
      <LectureCardFacts item={request} status={request.assignedToMe ? "שובצת להרצאה" : locked ? "השיבוץ נסגר" : `ענית: ${s.title} · ממתין להחלטת שיבוץ`} />
      {request.assignedToMe && !locked && (
        <p className="mt-2 text-sm text-[#5d7378]">שובצת להרצאה הזו, אם משהו השתנה — אפשר לעדכן, וניר יקבל הודעה ויחזור אליך</p>
      )}
      {isAlt && (
        <p className="mt-3 rounded-[10px] bg-[#fff7e8] px-3 py-2 text-sm font-semibold text-[#8a5a00]">
          המועד שהצעת: {formatDateLong(answer.date)} · {answer.time}
          {answer.note ? <span className="mt-0.5 block font-normal">{answer.note}</span> : null}
        </p>
      )}
      <AnimatePresence initial={false}>
        {showAlt && !locked && (
          <div key="alt" className="mt-3" data-no-open>
            <AltDateForm onSubmit={submitAlt} onCancel={() => setShowAlt(false)} />
          </div>
        )}
      </AnimatePresence>
    </LectureOpenable>
  );
}

export default AnsweredRequestRow;