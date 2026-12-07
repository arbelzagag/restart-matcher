import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Bell, CalendarClock, Check, X } from "lucide-react";
import { formatDateLong, daysFromToday, relativeLabel, formatMoney } from "@/lib/lecturer-format";
import { AltDateForm } from "@/components/lecturer/AltDateForm";
import ShowInCalendarButton from "@/components/lecturer/calendar/ShowInCalendarButton";

// שלוש תשובות, שלוש שפות צבע — כמו הזמנה ביומן: כן בירוק, לא באדום רך, אולי בענבר.
const BTN =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] border px-4 text-[15px] font-semibold transition-[background,box-shadow,border-color] duration-200 active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ACC1]";
const BTN_YES = "border-[#1a7f5a] bg-[#1a7f5a] text-white hover:bg-[#166a4b] hover:border-[#166a4b]";
const BTN_NO = "border-[#e3b4ae] bg-[#fdf1f0] text-[#a8322a] hover:bg-[#fbe4e1] hover:border-[#d99f98]";
const BTN_ALT = "border-[#e8cfa4] bg-[#fff7e8] text-[#8a5a00] hover:bg-[#fdeecd] hover:border-[#dcbc82]";

// כרטיס פנייה שממתינה לתשובה. primary = הפנייה הקרובה ביותר (מסומנת בפס טורקיז).
export function AvailabilityRequestCard({ request, primary, onRespond, onShowCalendar }) {
  const [showAlt, setShowAlt] = useState(false);
  const days = request.date ? daysFromToday(request.date) : null;
  const participants = request.participants == null ? "—" : `${request.participants} משתתפים`;

  return (
    <article
      className={`mb-5 rounded-[14px] border border-[#d5e2e4] bg-white px-6 py-6 shadow-[0_4px_16px_rgba(37,56,61,0.06)] ${
        primary ? "border-t-4 border-t-[#00ACC1]" : ""
      }`}
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h3 className="m-0 text-[20px] font-bold leading-[1.2] text-[#25383D] md:text-[22px]">{request.topic || "נושא יימסר בהמשך"}</h3>
        <div className="flex shrink-0 items-center gap-2">
          {request.date && onShowCalendar && <ShowInCalendarButton onClick={onShowCalendar} />}
          {days != null && (
            <span className="shrink-0 whitespace-nowrap rounded-lg bg-[#e0f4f7] px-3 py-1 text-[13px] font-semibold text-[#00808f]">
              {relativeLabel(days)}
            </span>
          )}
        </div>
      </div>

      {request.nudged && !request.locked && (
        <p className="mb-4 flex items-center gap-2 rounded-[10px] border border-[#e8cfa4] bg-[#fff7e8] px-4 py-3 text-[15px] font-semibold text-[#8a5a00]">
          <Bell className="h-4 w-4 shrink-0" /> תזכורת מניר: הבקשה ממתינה לתשובתך
        </p>
      )}

      <dl className="mb-4 grid grid-cols-1 border-y border-[#e3ecee] sm:grid-cols-3">
        <Row label="יום ותאריך" value={request.date ? formatDateLong(request.date) : "יימסר בהמשך"} />
        <Row label="שעה" value={request.time || "—"} />
        <Row label="משתתפים" value={participants} />
        <Row label="מיקום" value={request.location || "—"} />
        <Row label="ארגון" value={request.org || "—"} />
        <Row label="קהל" value={request.audience || "—"} />
        <Row label="הסכום שהוצע" value={request.fee != null ? formatMoney(request.fee) : "—"} />
      </dl>

      <AnimatePresence initial={false}>
        {request.locked ? (
          <p key="locked" className="rounded-[10px] bg-[#EEF4F4] px-4 py-3 text-[15px] text-[#5d7378]">השיבוץ להרצאה הזו נסגר — תודה על הזמינות</p>
        ) : showAlt ? (
          <AltDateForm key="alt" onSubmit={onRespond} onCancel={() => setShowAlt(false)} />
        ) : (
          <div key="actions" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button onClick={() => onRespond({ answer: "available" })} className={`${BTN} ${BTN_YES}`}>
              <Check className="h-[18px] w-[18px]" /> אני זמין
            </button>
            <button onClick={() => onRespond({ answer: "unavailable" })} className={`${BTN} ${BTN_NO}`}>
              <X className="h-[18px] w-[18px]" /> לא זמין
            </button>
            <button onClick={() => setShowAlt(true)} className={`${BTN} ${BTN_ALT}`}>
              <CalendarClock className="h-[18px] w-[18px]" /> הצע מועד אחר
            </button>
          </div>
        )}
      </AnimatePresence>
    </article>
  );
}

function Row({ label, value }) {
  return (
    <div className="py-3 text-[15px] text-[#25383D]">
      <dt className="mb-0.5 text-xs text-[#7b8f93]">{label}</dt>
      <dd className="m-0">{value}</dd>
    </div>
  );
}

export default AvailabilityRequestCard;