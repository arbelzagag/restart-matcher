import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { rankSummary } from "@/lib/lecturer-ranking";
import { slotText } from "@/lib/approval-validity";
import LecturerThumb from "./LecturerThumb";
import { PreferredMark } from "./LecturerMarks";

// מרצה שאישר זמינות: מי, לאיזה מועד ניתן האישור, נתוני ההתאמה הקיימים בשורה אחת, ופעולת השיבוץ.
// אישור שניתן למועד אחר מהמועד הנוכחי של הפנייה אינו פותח שיבוץ.
export default function ApprovedLecturerRow({ lecturer, invite, preferred, rank, valid, onAssign }) {
  const slot = slotText(invite);
  return (
    <div className="flex items-center gap-3 py-2.5">
      <LecturerThumb lecturer={lecturer} size="row" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-[15px] font-semibold text-foreground">{lecturer?.name || "מרצה"}</span>
          {preferred && <PreferredMark />}
        </div>
        <p className={`mt-0.5 inline-flex flex-wrap items-center gap-1 text-[12.5px] font-semibold ${valid ? "text-[hsl(144_56%_28%)]" : "text-destructive"}`}>
          {valid ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
          {valid ? "אישר זמינות" : "האישור ניתן למועד אחר"}
          {slot && <> {valid ? "למועד" : "·"} <bdi className="whitespace-nowrap tabular-nums">{slot}</bdi></>}
        </p>
        {rank && <p className="mt-0.5 truncate text-[12px] text-muted-foreground">{rankSummary(rank).join(" · ")}</p>}
      </div>
      <button
        type="button"
        onClick={onAssign}
        disabled={!valid}
        title={valid ? undefined : "יש לבקש מהמרצה זמינות למועד הנוכחי"}
        className="btn-primary h-8 shrink-0 px-3.5 text-[13px]"
      >
        שיבוץ להרצאה
      </button>
    </div>
  );
}