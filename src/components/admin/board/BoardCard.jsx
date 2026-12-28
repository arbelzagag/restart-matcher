import InquiryNumber from "@/components/admin/InquiryNumber";
import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { ConfirmationSendDialog } from "@/components/admin/profile/ConfirmationSendDialog";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { cardAlert, countersOf, followupOf, isUrgentCard, matchSignals, missingShort, missingText, urgencyText } from "@/lib/board-cards";
import { daysUntil } from "@/lib/next-action";
import LecturerLink from "@/components/admin/inquiry/LecturerLink";
import { stopProps } from "./BoardPopover";
import CardCounters from "./CardCounters";
import CardDate from "./CardDate";
import CardIndicators from "./CardIndicators";
import CardActions, { PlannedMenu } from "./CardActions";
import LecturerAvatar from "./LecturerAvatar";
import QuickComplete from "./QuickComplete";

const MATCHING = ["ממתין לתשובות", "מרצה נבחר"];

// פנייה בלוח — שלוש עמודות קבועות, זהות בכל השלבים: שם הלקוח ומתחתיו המספר והחיוויים · הפרט החשוב באותו שלב (מה להשלים · מוני התשובות · המרצה) · המועד.
// בפנייה חדשה אין פרט נוסף: שם ומספר בלבד. במסך צר — שם מול מועד, ומספר מול הפרט (board-row ב־index.css).
// לחיצה על הכרטיס פותחת את הפנייה; כפתורים וחלוניות בתוכו פועלים מהלוח, בלי להיכנס אליה.
export default function BoardCard({ o, history, lecturerOf, onOpen }) {
  const risk = !history && !!o.assignmentAtRisk;
  // שיבוץ מתוך הכרטיס — אותו חלון אישור של מסך הפנייה (מחיר, אישור הלקוח, הודעות).
  const [assignId, setAssignId] = useState(null);
  const { reload } = useOpportunityStore();
  const planned = !history && o.status === "אושרה";
  // התאמה ושיבוץ — מונים בלבד, בלי כפתורים ובלי טקסט חופשי.
  const matching = !history && !risk && MATCHING.includes(o.status);
  const alert = history || risk ? null : cardAlert(o);
  const stuck = matching && alert?.tone === "risk";
  const missing = o.status === "פרטים אושרו" ? missingText(o) : "";
  const late = !history && !planned && !!o.date && daysUntil(o.date) < 0 && o.status !== "חדשה";
  const urgent = !history && !late && isUrgentCard(o) ? urgencyText(o) : null;
  const lecturer = (history || planned) && !risk && o.lecturer ? lecturerOf(o.lecturer) : null;
  // בלי פרט בעמודה האמצעית (פנייה חדשה, שיבוץ בסיכון) — החיוויים נמשכים אליה.
  const plain = risk || (o.status === "חדשה" && !history);
  const name = o.org || o.contact || "פנייה";
  const open = (e) => {
    if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    if (e.type === "keydown") e.preventDefault();
    onOpen();
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`פתיחת הפנייה — ${name}`}
      onClick={open}
      onKeyDown={open}
      className={`board-row relative w-full cursor-pointer px-2 text-start transition-colors hover:bg-board-page/70 focus-visible:z-[1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 ${plain ? "board-row-plain" : ""} ${risk || stuck ? "before:absolute before:inset-y-1.5 before:start-0 before:w-[3px] before:rounded-full before:bg-signal-risk" : ""}`}
    >
      <span className="board-row-name truncate text-[14.5px] font-semibold leading-snug text-board-ink" title={o.contact && o.contact !== name ? `${name} · איש קשר: ${o.contact}` : name}>{name}</span>
      <span className="board-row-date flex items-center justify-end gap-0.5">
        <CardDate o={o} late={late} urgent={urgent} />
        {planned && (risk ? <span aria-hidden="true" className="w-[18px]" /> : <PlannedMenu o={o} lecturerOf={lecturerOf} onOpen={onOpen} />)}
      </span>
      <span className="board-row-meta flex min-w-0 items-center gap-x-2.5 text-[12.5px] leading-tight text-board-muted">
        <InquiryNumber number={o.number} />
        {stuck && <span title={alert.text} className="inline-flex text-signal-risk"><AlertTriangle className="h-3.5 w-3.5" strokeWidth={2.4} role="img" aria-label={alert.text} /></span>}
        <CardIndicators
          contactReview={o.contactReview}
          alert={planned || (o.status === "פרטים אושרו" && missing) ? alert : null}
          signals={matching ? [] : matchSignals(o)}
          followup={history || matching ? null : followupOf(o)}
          compact={planned && !!o.date && daysUntil(o.date) <= 0}
        />
        {!matching && <CardActions o={history ? { ...o, status: "בוצעה" } : o} lecturerOf={lecturerOf} onOpen={onOpen} onAssign={setAssignId} />}
      </span>
      <span className="board-row-side flex min-w-0 items-center text-[13px] leading-tight text-board-muted">
        {matching && <CardCounters counters={countersOf(o)} o={o} lecturerOf={lecturerOf} onAssign={setAssignId} onOpen={onOpen} />}
        {missing && <QuickComplete o={o} missing={{ label: "להשלמה", value: missing, short: missingShort(o) }} onOpen={onOpen} />}
        {o.status === "פרטים אושרו" && !missing && <span className="truncate text-board-ink">מוכן לבקשות זמינות</span>}
        {lecturer && (
          <LecturerLink lecturerId={o.lecturer} title={`לכרטיס של ${lecturer.name || "המרצה"}`} className="inline-flex min-w-0 items-center gap-2">
            <LecturerAvatar lecturer={lecturer} size={26} />
            <span className="truncate text-board-ink">{lecturer.name || "מרצה"}</span>
          </LecturerLink>
        )}
      </span>

      {assignId && (
        <span {...stopProps}>
          <ConfirmationSendDialog opportunity={o} lecturerId={assignId} open onClose={() => setAssignId(null)} onConfirm={() => reload()} />
        </span>
      )}
    </div>
  );
}
