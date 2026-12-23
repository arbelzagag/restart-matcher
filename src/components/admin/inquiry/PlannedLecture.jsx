import { Info } from "lucide-react";
import PlannedLecturerRow from "./PlannedLecturerRow";
import ExecutionSummary from "./ExecutionSummary";
import CorrectLecturer from "./CorrectLecturer";
import { pastDateError } from "@/lib/assign-gate";

// ההרצאה המתוכננת (שלב 5): המרצה המשובץ ופרטי הביצוע במרכז עבודה אחד, במשפחת הצבע של תפעול וביצוע.
// העריכה נעשית בקבוצות פרטי ההזמנה הקיימות (onEdit). מחיר ללקוח — מסך המנהל בלבד.
export default function PlannedLecture({ opportunity: o, form, lecturer, onEdit, onReplace, scheduleDirty }) {
  // הבקשה של המרצה המשובץ — לתגית ״שובץ ישירות״ / ״אושר בטלפון״ כשניר תיעד את הזמינות בעצמו.
  const invite = (o.invited || []).find((r) => r.lecturerId === o.lecturer && r.status !== "cancelled");
  return (
    <section id="assign" className="scroll-mt-6 space-y-2 rounded-2xl border border-board-ops/30 bg-board-ops-soft/60 p-2.5 md:p-3">
      <PlannedLecturerRow
        lecturerId={o.lecturer}
        lecturer={lecturer}
        preferred={(o.preferred || []).includes(o.lecturer)}
        invite={invite}
        onReplace={onReplace}
        // המועד עבר ומי שהעביר לא עודכן — תיקון בלי הודעות. לפני המועד: ״החלפת מרצה״ הרגילה.
        extra={o.lecturer && pastDateError(o.date) ? <CorrectLecturer opportunityId={o.id} currentId={o.lecturer} currentName={lecturer?.name} /> : null}
      />
      <ExecutionSummary form={form} noCharge={o.noClientCharge} volunteer={o.isVolunteer} onEdit={onEdit} />
      {/* מועד ומיקום שנשמרים מתעדכנים מיד גם אצל המרצה המשובץ, והוא מקבל על כך הודעה במערכת (בלי אימות זמינות מחדש). */}
      {scheduleDirty && (
        <p role="status" className="flex items-start gap-1.5 rounded-lg bg-signal-wait-soft px-3 py-2 text-[12.5px] font-semibold leading-snug text-signal-wait">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          בשמירה המרצה המשובץ יקבל הודעה על השינוי. כדאי לתאם איתו לפני כן.
        </p>
      )}
    </section>
  );
}