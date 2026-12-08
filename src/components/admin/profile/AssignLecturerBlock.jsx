import { AlertTriangle, CheckCircle2 } from "lucide-react";
import LecturerThumb from "@/components/admin/inquiry/LecturerThumb";
import { PreferredMark } from "@/components/admin/inquiry/LecturerMarks";
import { slotText } from "@/lib/approval-validity";

// המרצה שנבחר לשיבוץ: תמונה, שם וחיווי ירוק לאישור הזמינות — ולאיזה מועד ניתן האישור.
export default function AssignLecturerBlock({ lecturer, approval, valid, preferred }) {
  const slot = slotText(approval);
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5">
      <LecturerThumb lecturer={lecturer} size="row" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-[16px] font-bold text-foreground">{lecturer.name}</span>
          {preferred && <PreferredMark />}
        </div>
        {valid ? (
          <p className="mt-0.5 inline-flex flex-wrap items-center gap-1 text-[12.5px] font-semibold text-[hsl(144_56%_28%)]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> אישר זמינות
            {slot && <> למועד <bdi className="whitespace-nowrap tabular-nums">{slot}</bdi></>}
          </p>
        ) : (
          <p className="mt-0.5 inline-flex flex-wrap items-center gap-1 text-[12.5px] font-semibold text-destructive">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {approval ? "האישור ניתן למועד אחר" : "אין אישור זמינות פעיל"}
            {slot && <> · <bdi className="whitespace-nowrap tabular-nums">{slot}</bdi></>}
          </p>
        )}
      </div>
    </div>
  );
}