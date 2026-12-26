import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { formatDateLong, daysFromToday } from "@/lib/lecturer-format";
import ShowInCalendarButton from "@/components/lecturer/calendar/ShowInCalendarButton";
import LectureOpenable from "@/components/lecturer/LectureOpenable";
import { ChevronLeft } from "lucide-react";
import { useLectureDetails } from "@/lib/lecture-details-context";
import { AltDateForm } from "@/components/lecturer/AltDateForm";
import LectureCardHead from "@/components/lecturer/LectureCardHead";
import LectureCardFacts from "@/components/lecturer/LectureCardFacts";
import OpenDateBadge from "@/components/OpenDateBadge";

const STATES = {
  available: { title: "המועד מתאים לי", pill: "bg-[#e7f5ee] text-[#1a7f5a]" },
  alternative: { title: "מועד אחר", pill: "bg-[#fff3de] text-[#8a5a00]" },
  unavailable: { title: "המועד לא מתאים לי", pill: "bg-[#fdf1f0] text-[#a8322a]" },
  closed: { title: "השיבוץ נסגר", pill: "bg-[#EEF4F4] text-[#5d7378]" },
};

const OPTIONS = [
  ["available", "המועד מתאים לי", "disabled:bg-[#e7f5ee] disabled:text-[#1a7f5a]"],
  ["unavailable", "המועד לא מתאים לי", "disabled:bg-[#fdf1f0] disabled:text-[#a8322a]"],
];

// מועד פתוח: אותן תשובות, בניסוח של עניין ולא של זמינות.
const OPEN_TITLES = { available: "יש לי עניין", alternative: "הצעת מועדים", unavailable: "לא מתאים לי" };
const OPEN_DONE = {
  available: "ענית שיש לך עניין. תודה! אפשר לשנות את התשובה בכל עת עד לשיבוץ.",
  unavailable: "ענית: לא מתאים לי. אפשר לשנות את התשובה בכל עת עד לשיבוץ.",
};

const BTN =
  "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[#c7d8db] bg-white px-4 text-sm font-semibold text-[#25383D] transition-[background,box-shadow] duration-200 hover:bg-[#EEF4F4] active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ACC1] disabled:cursor-default disabled:border-transparent";

// פנייה שכבר נענתה — פרטי הזימון ואפשרות לשנות תשובה או להציע מועד אחר עד סגירת השיבוץ.
export function AnsweredRequestRow({ request, answer, onChange, onShowCalendar }) {
  const [showAlt, setShowAlt] = useState(false);
  const openLecture = useLectureDetails();
  const locked = request.locked || answer.answer === "closed";
  const open = !!request.openDate;
  const base = STATES[locked ? "closed" : answer.answer] || STATES.available;
  const s = open && !locked && OPEN_TITLES[answer.answer] ? { ...base, title: OPEN_TITLES[answer.answer] } : base;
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
          {open && <OpenDateBadge className="mb-1" />}
          <LectureCardHead item={request} onOpen={onOpen} />
        </div>
        {(locked || !onChange) && <span className={`shrink-0 rounded-lg px-3 py-1 text-[13px] font-semibold ${s.pill}`}>{s.title}</span>}
        {/* ״הצג בלוח״ בתוך שורה — במובייל הוא לא נמתח לכל הרוחב. */}
        {/* ״הצג בלוח״ — רק כשהאירוע מופיע בלוח: בקשה מהיום והלאה, או הרצאה שאני משובץ אליה (מוצגת גם בעבר). */}
        {request.date && onShowCalendar && (request.assignedToMe || daysFromToday(request.date) >= 0) && (
          <div className="flex shrink-0" data-no-open>
            <ShowInCalendarButton onClick={onShowCalendar} />
          </div>
        )}
        {/* שורת כפתורי התשובה — לחיצה בה (גם ברווח בין הכפתורים) לא פותחת את פרטי ההרצאה. */}
        {!locked && onChange && (
          <div className="flex shrink-0 flex-wrap gap-2" data-no-open>
            {OPTIONS.map(([key, label, on]) => (
              <button key={key} onClick={() => onChange({ answer: key })} disabled={answer.answer === key} aria-pressed={answer.answer === key} className={`${BTN} ${answer.answer === key ? on : ""}`}>
                {open ? OPEN_TITLES[key] : label}
              </button>
            ))}
            <button onClick={() => setShowAlt((v) => !v)} aria-pressed={isAlt} className={`${BTN} ${isAlt ? "border-[#e8cfa4] bg-[#fff7e8] text-[#8a5a00]" : ""}`}>
              {open ? "מועדים שנוחים לי" : "להציע מועד אחר"}
            </button>
          </div>
        )}
        {onOpen && <ChevronLeft className="hidden h-4 w-4 shrink-0 text-[#7b8f93] sm:block" aria-hidden />}
      </div>
      <LectureCardFacts item={request} status={request.assignedToMe ? "שובצת להרצאה" : locked ? "השיבוץ נסגר" : `ענית: ${s.title} · ממתין להחלטת שיבוץ`} />
      {open && !locked && OPEN_DONE[answer.answer] && (
        <p className="mt-2 rounded-[10px] bg-[#f6f5fe] px-3 py-2 text-sm text-[#3d3394]">{OPEN_DONE[answer.answer]}</p>
      )}
      {request.assignedToMe && !locked && (
        <p className="mt-2 text-sm text-[#5d7378]">שובצת להרצאה הזו, אם משהו השתנה — אפשר לעדכן, וניר יקבל הודעה ויחזור אליך</p>
      )}
      {isAlt && (
        <p className="mt-3 rounded-[10px] bg-[#fff7e8] px-3 py-2 text-sm font-semibold text-[#8a5a00]">
          {open ? "המועד המועדף שהצעת" : "המועד שהצעת"}: {formatDateLong(answer.date)} · {answer.time}
          {answer.note ? <span className="mt-0.5 block font-normal">{open ? `מועדים נוספים: ${answer.note}` : answer.note}</span> : null}
        </p>
      )}
      <AnimatePresence initial={false}>
        {showAlt && !locked && (
          <div key="alt" className="mt-3" data-no-open>
            <AltDateForm open={open} onSubmit={submitAlt} onCancel={() => setShowAlt(false)} />
          </div>
        )}
      </AnimatePresence>
    </LectureOpenable>
  );
}

export default AnsweredRequestRow;