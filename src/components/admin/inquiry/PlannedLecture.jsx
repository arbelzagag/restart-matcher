import { Info } from "lucide-react";
import PlannedLecturerRow from "./PlannedLecturerRow";
import ExecutionSummary from "./ExecutionSummary";
import AssignmentRiskBanner from "./AssignmentRiskBanner";

// ההרצאה המתוכננת (שלב 5): המרצה המשובץ ופרטי הביצוע במרכז עבודה אחד, במשפחת הצבע של תפעול וביצוע.
// העריכה נעשית בקבוצות פרטי ההזמנה הקיימות (onEdit). מחיר ללקוח — מסך המנהל בלבד.
export default function PlannedLecture({ opportunity: o, form, lecturer, lecturerRemoved = false, onEdit, onReplace, scheduleDirty }) {
  // הבקשה של המרצה המשובץ — לתגית ״שובץ ישירות״ / ״אושר בטלפון״ כשניר תיעד את הזמינות בעצמו.
  const invite = (o.invited || []).find((r) => r.lecturerId === o.lecturer && r.status !== "cancelled");
  return (
    <section id="assign" className="scroll-mt-6 space-y-2 rounded-2xl border border-board-ops/30 bg-board-ops-soft/60 p-2.5 md:p-3">
      <AssignmentRiskBanner opportunity={o} lecturerName={lecturer?.name} onReplace={onReplace} />
      <PlannedLecturerRow
        lecturerId={o.lecturer}
        lecturer={lecturer}
        removed={lecturerRemoved}
        preferred={(o.preferred || []).includes(o.lecturer)}
        invite={invite}
        onReplace={onReplace}
      />
      <ExecutionSummary form={form} noCharge={o.noClientCharge} volunteer={o.isVolunteer} onEdit={onEdit} />
      {/* כך זה עובד היום: מועד ומיקום שנשמרים מתעדכנים מיד גם אצל המרצה המשובץ, בלי אימות זמינות מחדש. */}
      {scheduleDirty && (
        <p role="status" className="flex items-start gap-1.5 rounded-lg bg-signal-wait-soft px-3 py-2 text-[12.5px] font-semibold leading-snug text-signal-wait">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          שינוי במועד, בשעה, במיקום או באופן ההרצאה יעודכן בשמירה גם אצל המרצה המשובץ. יש לתאם אותו מול המרצה לפני השמירה.
        </p>
      )}
    </section>
  );
}