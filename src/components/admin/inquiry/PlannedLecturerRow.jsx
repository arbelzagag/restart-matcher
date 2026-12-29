import { MoreVertical, Pencil, Phone, Repeat, UserCheck, UserMinus } from "lucide-react";
import { answerTagOf, isDirectEntry } from "@/lib/answer-tag";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import LecturerContacts from "./LecturerContacts";
import LecturerThumb from "./LecturerThumb";
import LecturerLink from "./LecturerLink";
import { PreferredMark } from "./LecturerMarks";

const ITEM = "gap-2.5 text-[14px]";

// גם בהרצאה שהתקיימה: label — הכיתוב מתחת לשם; בתפריט מוצגות רק פעולות שהועברו.
// המרצה המשובץ בהרצאה מתוכננת: תמונה, שם, ״מרצה משובץ״, אייקוני הקשר, ותפריט ⋮ לפעולות הנדירות.
// invite — הבקשה של המרצה המשובץ: כשניר תיעד את הזמינות בעצמו מוצגת תגית (״שובץ ישירות · בטלפון״ / ״אושר בטלפון · ניר״).
// removed — המרצה המשובץ נמחק מהמערכת (רשימת המרצים נטענה ואין בה אותו).
export default function PlannedLecturerRow({ lecturerId, lecturer, removed = false, preferred, invite, atRisk, label = "מרצה משובץ", onReplace, onRelease, onEdit }) {
  // מרצה משובץ שנמחק מהמערכת (למשל בלוח הבקרה של Base44): אומרים את זה במפורש, ו«החלפת מרצה» עובדת.
  const name = removed ? "מרצה שנמחק מהמערכת" : lecturer?.name || "מרצה";
  const tag = answerTagOf(invite);
  const tagText = tag && (isDirectEntry(invite) ? tag.text.replace(/^אושר/, "שובץ ישירות").replace(/ · ניר$/, "") : tag.text);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <LecturerThumb lecturer={lecturer} size="row" />
      <div className="min-w-0 flex-1 basis-[150px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <LecturerLink lecturerId={removed ? null : lecturerId} title={`לכרטיס של ${name}`} className="truncate text-[17px] font-bold text-foreground hover:text-primary">
            {name}
          </LecturerLink>
          {preferred && <PreferredMark />}
        </div>
        {removed && (
          <span className="mt-0.5 inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[12px] font-semibold text-amber-900">
            המרצה המשובץ נמחק מהמערכת. כדי לשבץ מרצה אחר — «החלפת מרצה»
          </span>
        )}
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[13px] font-semibold">
          {!atRisk && !removed && (
            <span className="inline-flex items-center gap-1 text-signal-ok"><UserCheck className="h-3.5 w-3.5" aria-hidden="true" /> {label}</span>
          )}
          {tag && (
            <span title={tag.title} className="inline-flex items-center gap-1 text-muted-foreground"><Phone className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" /> {tagText}</span>
          )}
        </p>
      </div>
      <div className="ms-auto flex shrink-0 items-center">
        {lecturer && !removed && <LecturerContacts lecturer={lecturer} reminder={false} />}
        {removed && onReplace && (
          <button type="button" onClick={onReplace} className="btn-ghost h-[38px] px-3 text-[13px]">
            <Repeat className="h-4 w-4" aria-hidden="true" /> החלפת מרצה
          </button>
        )}
        <DropdownMenu dir="rtl" modal={false}>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label="עוד פעולות להרצאה" title="עוד פעולות" className="contact-icon"><MoreVertical className="h-4 w-4" /></button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[190px]">
            <DropdownMenuItem onSelect={onReplace} className={ITEM}><Repeat className="h-4 w-4" /> החלפת מרצה</DropdownMenuItem>
            {onEdit && <DropdownMenuItem onSelect={onEdit} className={ITEM}><Pencil className="h-4 w-4" /> עריכת פרטי ההרצאה</DropdownMenuItem>}
            {onRelease && <DropdownMenuSeparator />}
            {onRelease && <DropdownMenuItem onSelect={onRelease} className={ITEM}><UserMinus className="h-4 w-4" /> שחרור השיבוץ</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}