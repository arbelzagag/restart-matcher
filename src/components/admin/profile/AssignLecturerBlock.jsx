import { AlertTriangle, CheckCircle2, Phone } from "lucide-react";
import LecturerThumb from "@/components/admin/inquiry/LecturerThumb";
import { PreferredMark } from "@/components/admin/inquiry/LecturerMarks";
import { slotText } from "@/lib/approval-validity";

// המרצה שנבחר לשיבוץ: תמונה, שם, ובשורה אחת — האם יש אישור למועד של ההרצאה.
// direct — שיבוץ ישיר: הזמינות תואמה בשיחה ותירשם יחד עם השיבוץ.
export default function AssignLecturerBlock({ lecturer, approval, valid, preferred, direct }) {
  const slot = slotText(approval);
  const [Icon, tone, text] = direct
    ? [Phone, "text-signal-ok", "הזמינות תואמה בשיחה"]
    : valid
    ? [CheckCircle2, "text-signal-ok", "התקבל אישור למועד הזה"]
    : [AlertTriangle, "text-[#8a5a12]", approval ? (slot ? "האישור הוא למועד אחר:" : "התקבלה התעניינות, בלי מועד") : "אין אישור זמינות פעיל"];
  return (
    <div className="flex items-center gap-3">
      <LecturerThumb lecturer={lecturer} size="row" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-[17px] font-bold text-foreground">{lecturer.name}</span>
          {preferred && <PreferredMark />}
        </div>
        <p className={`mt-0.5 flex items-start gap-1 text-[13px] font-semibold ${tone}`}>
          <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{text}{!direct && !valid && slot && <> <bdi className="whitespace-nowrap tabular-nums">{slot}</bdi></>}</span>
        </p>
      </div>
    </div>
  );
}
