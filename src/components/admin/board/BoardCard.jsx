import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { ConfirmationSendDialog } from "@/components/admin/profile/ConfirmationSendDialog";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { cardAlert, countersOf, followupOf, isUrgentCard, matchSignals, missingText, urgencyText } from "@/lib/board-cards";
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

// כרטיס פנייה בשתי שורות: שם הלקוח מול המועד, ומספר הפנייה מול הפרט החשוב באותו שלב
// (איש קשר · מה להשלים · מוני התשובות · המרצה). שורה שלישית רק כשיש מה לעשות עכשיו.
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
      className={`w-full cursor-pointer rounded-lg border ${risk || stuck ? "border-signal-risk/50" : "border-board-line"} bg-card px-3 py-2 text-start transition-[border-color,box-shadow] hover:border-board-muted/50 hover:shadow-[0_2px_8px_rgba(36,50,74,.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-1`}
    >
      <div className="flex min-h-6 items-center justify-between gap-3">
        <span className="min-w-0 truncate text-[15.5px] font-semibold leading-tight text-board-ink" title={name}>{name}</span>
        <span className="flex shrink-0 items-center gap-1">
          <CardDate o={o} late={late} urgent={urgent} />
          {planned && !risk && <PlannedMenu o={o} lecturerOf={lecturerOf} onOpen={onOpen} />}
        </span>
      </div>
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-3 text-[13px] leading-tight text-board-muted">
        <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
          {o.number ? `פנייה ${o.number}` : ""}
          {stuck && <span title={alert.text} className="inline-flex text-signal-risk"><AlertTriangle className="h-3.5 w-3.5" strokeWidth={2.4} role="img" aria-label={alert.text} /></span>}
        </span>
        {o.status === "חדשה" && o.org && o.contact && <span className="min-w-0 truncate" title={`איש קשר: ${o.contact}`}>{o.contact}</span>}
        {missing && <QuickComplete o={o} missing={{ label: "להשלמה", value: missing }} onOpen={onOpen} />}
        {o.status === "פרטים אושרו" && !missing && <span className="font-semibold text-board-ink">מוכן לבקשות זמינות</span>}
        {matching && <CardCounters counters={countersOf(o)} o={o} lecturerOf={lecturerOf} onAssign={setAssignId} onOpen={onOpen} />}
        {lecturer && (
          <LecturerLink lecturerId={o.lecturer} title={`לכרטיס של ${lecturer.name || "המרצה"}`} className="inline-flex min-w-0 items-center gap-1.5">
            <LecturerAvatar lecturer={lecturer} size={26} />
            <span className="truncate">{lecturer.name || "מרצה"}</span>
          </LecturerLink>
        )}
      </div>

      <CardIndicators
        contactReview={o.contactReview}
        alert={planned || (o.status === "פרטים אושרו" && missing) ? alert : null}
        signals={matching ? [] : matchSignals(o)}
        followup={history || matching ? null : followupOf(o)}
      />
      {!matching && <CardActions o={history ? { ...o, status: "בוצעה" } : o} lecturerOf={lecturerOf} onOpen={onOpen} onAssign={setAssignId} />}
      {assignId && (
        <span {...stopProps}>
          <ConfirmationSendDialog opportunity={o} lecturerId={assignId} open onClose={() => setAssignId(null)} onConfirm={() => reload()} />
        </span>
      )}
    </div>
  );
}
