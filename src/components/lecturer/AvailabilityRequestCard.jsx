import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { CalendarClock, Check, X } from "lucide-react";
import LectureCardHead from "@/components/lecturer/LectureCardHead";
import { placeOf } from "@/components/lecturer/LectureCardFacts";
import { daysFromToday, relativeLabel } from "@/lib/lecturer-format";
import { AltDateForm } from "@/components/lecturer/AltDateForm";
import ShowInCalendarButton from "@/components/lecturer/calendar/ShowInCalendarButton";
import LectureOpenable from "@/components/lecturer/LectureOpenable";
import { useLectureDetails } from "@/lib/lecture-details-context";
import OpenDateBadge from "@/components/OpenDateBadge";

// שלוש תשובות, שלוש שפות צבע — כמו הזמנה ביומן: כן בירוק, לא באדום רך, אולי בענבר.
const BTN =
  "inline-flex min-h-11 cursor-pointer whitespace-nowrap items-center justify-center gap-1.5 rounded-[10px] border px-3.5 text-[14px] font-semibold transition-[background,box-shadow,border-color] duration-200 active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ACC1]";
const BTN_YES = "border-[#1a7f5a] bg-[#1a7f5a] text-white hover:bg-[#166a4b] hover:border-[#166a4b]";
const BTN_NO = "border-[#e3b4ae] bg-[#fdf1f0] text-[#a8322a] hover:bg-[#fbe4e1] hover:border-[#d99f98]";
const BTN_ALT = "border-[#e8cfa4] bg-[#fff7e8] text-[#8a5a00] hover:bg-[#fdeecd] hover:border-[#dcbc82]";

// כרטיס פנייה שממתינה לתשובה. הפרטים מימין והתשובה באותה שורה משמאל; במסך צר — מתחתם.
export function AvailabilityRequestCard({ request, onRespond, onShowCalendar }) {
  const [showAlt, setShowAlt] = useState(false);
  const openLecture = useLectureDetails();
  const days = request.date ? daysFromToday(request.date) : null;
  const participants = request.participants == null || request.participants === "" ? TBD : `${request.participants} משתתפים`;
  const values = request.values || [];
  // לחיצה על הכרטיס פותחת את פרטי ההרצאה המלאים — חוץ מכפתורי התשובה, ״הצג בלוח״ וטופס המועד החלופי.
  const onOpen = openLecture && request.opportunityId ? () => openLecture(request.opportunityId, request) : null;
  // מועד פתוח: הבקשה נשלחה בלי תאריך ושעה — שואלים על עניין, לא על זמינות.
  const open = !!request.openDate;

  const facts = [placeOf(request), participants, request.audience].filter(Boolean).join(" · ");

  return (
    <LectureOpenable
      as="article"
      onOpen={onOpen}
      hasActions
      className={`mb-3 rounded-xl border bg-card px-5 py-4 ${open ? "border-dashed border-[#9d92e6]" : "border-border"}`}
    >
      {open && <OpenDateBadge size="md" className="mb-2" />}
      {request.update && <UpdateNote update={request.update} />}
      <div className={`flex flex-col gap-4 ${showAlt ? "" : "xl:flex-row xl:items-center xl:gap-6"}`}>
      <div className="min-w-0 flex-1">
        <LectureCardHead item={request} onOpen={onOpen}>
          {/* ״הצג בלוח״ — רק כשהבקשה מופיעה בלוח (מהיום והלאה). */}
          {days != null && <span className="shrink-0 whitespace-nowrap text-[13px] text-muted-foreground">{relativeLabel(days)}</span>}
          {request.date && onShowCalendar && days >= 0 && <ShowInCalendarButton onClick={onShowCalendar} />}
        </LectureCardHead>
        <p className="m-0 mt-1.5 text-[13.5px] text-muted-foreground">{facts}</p>
        {values.length > 0 && <p className="m-0 mt-0.5 text-[13.5px] text-muted-foreground">ערכים שהלקוח ביקש: <span className="text-foreground">{values.join(" · ")}</span></p>}
        {open && !request.locked && <p className="m-0 mt-1.5 text-[13.5px] text-[#3d3394]">ההרצאה עוד בשלבי תכנון והמועד פתוח. אם היא מתאימה לך, אפשר לסמן שיש לך עניין או להציע מועדים שנוחים לך.</p>}
      </div>

      {/* אזור הפעולות — לחיצה בו (גם ברווח בין הכפתורים) לא פותחת את פרטי ההרצאה. */}
      <div data-no-open className="xl:shrink-0">
      <AnimatePresence initial={false}>
        {request.locked ? (
          <p key="locked" className="rounded-[10px] bg-[#EEF4F4] px-4 py-3 text-[15px] text-[#5d7378]">השיבוץ להרצאה הזו נסגר — תודה על הזמינות</p>
        ) : showAlt ? (
          <AltDateForm key="alt" open={open} onSubmit={onRespond} onCancel={() => setShowAlt(false)} />
        ) : (
          <div key="actions" className="grid grid-cols-1 gap-2 sm:grid-cols-3 xl:flex">
            <button onClick={() => onRespond({ answer: "available" })} className={`${BTN} ${BTN_YES}`}>
              <Check className="h-4 w-4" /> {open ? "יש לי עניין" : "המועד מתאים לי"}
            </button>
            <button onClick={() => onRespond({ answer: "unavailable" })} className={`${BTN} ${BTN_NO}`}>
              <X className="h-4 w-4" /> {open ? "לא מתאים לי" : "המועד לא מתאים לי"}
            </button>
            <button onClick={() => setShowAlt(true)} className={`${BTN} ${BTN_ALT}`}>
              <CalendarClock className="h-4 w-4" /> {open ? "מועדים שנוחים לי" : "להציע מועד אחר"}
            </button>
          </div>
        )}
      </AnimatePresence>
      </div>
      </div>
    </LectureOpenable>
  );
}

const TBD = "מספר משתתפים טרם נקבע";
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

export default AvailabilityRequestCard;