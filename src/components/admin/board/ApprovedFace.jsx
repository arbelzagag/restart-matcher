import { scoreLecturer } from "@/lib/lecturer-ranking";
import { approvalValid, slotText } from "@/lib/approval-validity";
import { pastDateError } from "@/lib/assign-gate";
import FacePopover from "./FacePopover";

// מרצה שאישר זמינות — תמונה בלבד; בחלונית: ההתאמה והשיבוץ.
export default function ApprovedFace({ o, invite, lecturer, preferred, onAssign, onOpen, size = 36 }) {
  // מועד שעבר — אין שיבוץ מהלוח; קובעים מועד חדש בתוך הפנייה.
  const past = !!pastDateError(o.date);
  const valid = approvalValid(invite, o) && !past;
  const { matched, total } = scoreLecturer(lecturer || {}, o.valueNames || []);

  return (
    <FacePopover lecturer={lecturer} preferred={preferred} label="פרטים ושיבוץ" size={size}>
      {(close) => (
        <>
          <div className="mt-0.5 text-[12.5px] leading-snug text-board-muted">
            {preferred && <div>העדפת הלקוח</div>}
            <div>{total ? `${matched.length} מתוך ${total} ערכים תואמים` : "לא נבחרו ערכים ללקוח"}</div>
          </div>
          {past && <div className="mt-1 text-[12.5px] font-semibold leading-snug text-signal-risk">המועד עבר · יש לקבוע מועד חדש</div>}
          {!valid && !past && (
            <div className="mt-1 text-[12.5px] font-semibold leading-snug text-signal-risk">
              אישור למועד קודם{slotText(invite) && <> · <bdi className="tabular-nums">{slotText(invite)}</bdi></>}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              close();
              if (valid) onAssign(invite.lecturerId);
              else onOpen();
            }}
            className={`mt-2.5 inline-flex min-h-8 w-full items-center justify-center rounded-lg text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${valid ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border border-board-line bg-card text-board-ink hover:bg-secondary"}`}
          >
            {valid ? "שיבוץ" : past ? "לפנייה ←" : "לבקשת אישור בפנייה ←"}
          </button>
        </>
      )}
    </FacePopover>
  );
}
