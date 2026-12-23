import { topicLine } from "@/lib/topic-label";
import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { CalendarClock, Check, X } from "lucide-react";
import { formatDateLong, daysFromToday, relativeLabel } from "@/lib/lecturer-format";
import { AltDateForm } from "@/components/lecturer/AltDateForm";
import ShowInCalendarButton from "@/components/lecturer/calendar/ShowInCalendarButton";
import OpenDateBadge from "@/components/OpenDateBadge";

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
  const participants = request.participants == null || request.participants === "" ? TBD : `${request.participants} משתתפים`;
  const values = request.values || [];
  // מועד פתוח: הבקשה נשלחה בלי תאריך ושעה — שואלים על עניין, לא על זמינות.
  const open = !!request.openDate;

  return (
    <article
      className={`mb-5 rounded-[14px] border bg-white px-6 py-6 shadow-[0_4px_16px_rgba(37,56,61,0.06)] ${
        open ? "border-[1.5px] border-dashed border-[#9d92e6]" : `border-[#d5e2e4] ${primary ? "border-t-4 border-t-[#00ACC1]" : ""}`
      }`}
    >
      {open && <OpenDateBadge size="md" className="mb-3" />}
      {request.update && <UpdateNote update={request.update} />}
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="m-0 text-[20px] font-bold leading-[1.2] text-[#25383D] md:text-[22px]">{request.org || "ארגון טרם נקבע"}</h3>
          <p className="m-0 mt-1 text-[16px] font-semibold leading-snug text-[#3d5458]">{topicLine(request.topic)}</p>
          {values.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[#7b8f93]">ערכים שהלקוח ביקש:</span>
              {values.map((v) => (
                <span key={v} className="rounded-md bg-[#e0f4f7] px-2 py-0.5 text-[12.5px] font-semibold text-[#00808f]">{v}</span>
              ))}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {request.date && onShowCalendar && <ShowInCalendarButton onClick={onShowCalendar} />}
          {days != null && (
            <span className="shrink-0 whitespace-nowrap rounded-lg bg-[#e0f4f7] px-3 py-1 text-[13px] font-semibold text-[#00808f]">
              {relativeLabel(days)}
            </span>
          )}
        </div>
      </div>

      <dl className="mb-4 grid grid-cols-1 border-y border-[#e3ecee] sm:grid-cols-3">
        {open ? (
          <Row label="מועד" value="ייקבע בהמשך, יחד איתך" />
        ) : (
          <>
            <Row label="יום ותאריך" value={request.date ? formatDateLong(request.date) : TBD} />
            <Row label="שעה" value={request.time || TBD} />
          </>
        )}
        <Row label="מיקום ואופן ההרצאה" value={placeOf(request)} />
        <Row label="משתתפים" value={participants} />
        <Row label="קהל יעד" value={request.audience || TBD} />
      </dl>

      {!request.locked && (open ? (
        <p className="mb-3 rounded-[10px] bg-[#f6f5fe] px-3 py-2 text-[14px] leading-relaxed text-[#3d3394]">
          ההרצאה עוד בשלבי תכנון והמועד פתוח. אם היא מתאימה לך, אפשר לסמן שיש לך עניין או להציע מועדים שנוחים לך.
        </p>
      ) : (
        <p className="mb-3 text-[13.5px] text-[#5d7378]">אישור זמינות אינו שיבוץ סופי. ניר יעדכן אותך אם נבחרת להרצאה.</p>
      ))}

      <AnimatePresence initial={false}>
        {request.locked ? (
          <p key="locked" className="rounded-[10px] bg-[#EEF4F4] px-4 py-3 text-[15px] text-[#5d7378]">השיבוץ להרצאה הזו נסגר — תודה על הזמינות</p>
        ) : showAlt ? (
          <AltDateForm key="alt" open={open} onSubmit={onRespond} onCancel={() => setShowAlt(false)} />
        ) : (
          <div key="actions" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button onClick={() => onRespond({ answer: "available" })} className={`${BTN} ${BTN_YES}`}>
              <Check className="h-[18px] w-[18px]" /> {open ? "יש לי עניין" : "המועד מתאים לי"}
            </button>
            <button onClick={() => onRespond({ answer: "unavailable" })} className={`${BTN} ${BTN_NO}`}>
              <X className="h-[18px] w-[18px]" /> {open ? "לא מתאים לי" : "המועד לא מתאים לי"}
            </button>
            <button onClick={() => setShowAlt(true)} className={`${BTN} ${BTN_ALT}`}>
              <CalendarClock className="h-[18px] w-[18px]" /> {open ? "מועדים שנוחים לי" : "להציע מועד אחר"}
            </button>
          </div>
        )}
      </AnimatePresence>
    </article>
  );
}

const TBD = "טרם נקבע";
const ANSWER_TEXT = { available: "זמין", unavailable: "לא זמין" };
const dmy = (d) => (d ? d.split("-").reverse().join("/") : "");

// בקשה שעודכנה — כמו זימון שעודכן ביומן: מה השתנה, מה היה קודם ומה ענית.
function UpdateNote({ update }) {
  const answered = ANSWER_TEXT[update.answer];
  const date = update.kind === "date";
  return (
    <div className="mb-3 space-y-1.5">
      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[12.5px] font-bold ${date ? "bg-[#eeedfe] text-[#3c3489]" : "bg-[#faece7] text-[#712b13]"}`}>
        {date ? "המועד עודכן" : "חיפוש מחדש"}
      </span>
      <p className="m-0 text-[14px] text-[#3d5458]">
        {date
          ? <>המועד הקודם: <s>{dmy(update.date)}{update.time && ` · ${update.time}`}</s>{answered && <> · ענית ״{answered}״</>}. מתאים לך המועד החדש?</>
          : <>ההרצאה חזרה לחיפוש מרצה.{answered && <> ענית ״{answered}״ בפעם הקודמת.</>} עדיין מתאים לך?</>}
      </p>
    </div>
  );
}

// מיקום ואופן ההרצאה בשורה אחת: וירטואלי · או ״כתובת · פיזי״.
function placeOf(r) {
  if (r.format === "virtual") return "וירטואלי";
  if (r.format === "physical") return `${r.location || "מיקום טרם נקבע"} · פיזי`;
  return r.location || TBD;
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