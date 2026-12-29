import { Phone, Repeat, UserCheck } from "lucide-react";
import { answerTagOf, isDirectEntry } from "@/lib/answer-tag";
import LecturerContactButtons from "@/components/admin/LecturerContactButtons";
import LecturerThumb from "./LecturerThumb";
import LecturerLink from "./LecturerLink";
import { PreferredMark } from "./LecturerMarks";

// המרצה המשובץ בהרצאה מתוכננת: תמונה, שם, חיווי ״מרצה משובץ״, פעולות התקשורת הקיימות והחלפת מרצה.
// invite — הבקשה של המרצה המשובץ: כשניר תיעד את הזמינות בעצמו מוצגת תגית (״שובץ ישירות · בטלפון״ / ״אושר בטלפון · ניר״).
// removed — המרצה המשובץ נמחק מהמערכת (רשימת המרצים נטענה ואין בה אותו).
export default function PlannedLecturerRow({ lecturerId, lecturer, removed = false, preferred, invite, onReplace }) {
  // מרצה משובץ שנמחק מהמערכת (למשל בלוח הבקרה של Base44): אומרים את זה במפורש, ו«החלפת מרצה» עובדת.
  const name = removed ? "מרצה שנמחק מהמערכת" : lecturer?.name || "מרצה";
  const tag = answerTagOf(invite);
  const tagText = tag && (isDirectEntry(invite) ? tag.text.replace(/^אושר/, "שובץ ישירות").replace(/ · ניר$/, "") : tag.text);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-card px-3.5 py-2.5">
      <LecturerThumb lecturer={lecturer} size="row" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <LecturerLink lecturerId={removed ? null : lecturerId} title={`לכרטיס של ${name}`} className="truncate text-[16px] font-bold text-foreground hover:text-primary">
            {name}
          </LecturerLink>
          {preferred && <PreferredMark />}
        </div>
        {removed ? (
          <span className="mt-0.5 inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[12px] font-semibold text-amber-900">
            המרצה המשובץ נמחק מהמערכת. כדי לשבץ מרצה אחר — «החלפת מרצה»
          </span>
        ) : (
          <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-signal-ok-soft px-2 py-0.5 text-[12px] font-bold text-signal-ok">
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" /> מרצה משובץ
          </span>
        )}
        {tag && (
          <span title={tag.title} className="ms-1.5 mt-0.5 inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[12px] font-semibold text-primary">
            <Phone className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" /> {tagText}
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {!removed && <LecturerContactButtons phone={lecturer?.phone} name={name} />}
        {onReplace && (
          <button type="button" onClick={onReplace} className="btn-ghost h-[38px] px-3 text-[13px]">
            <Repeat className="h-4 w-4" aria-hidden="true" /> החלפת מרצה
          </button>
        )}
      </div>
    </div>
  );
}