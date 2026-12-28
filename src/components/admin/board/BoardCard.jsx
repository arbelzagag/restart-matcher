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

// כרטיס פנייה בשתי שורות: שם הלקוח מול המועד, ומספר הפנייה מול הפרט החשוב באותו שלב
// (איש קשר · מה להשלים · מוני התשובות · המרצה). פעולות ומעקב יושבים באותה שורה, ויורדים שורה רק כשאין מקום.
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
      className={`relative w-full ${matching ? "board-match-row" : ""} cursor-pointer px-2.5 py-2 text-start transition-colors hover:bg-board-page/70 focus-visible:z-[1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${risk || stuck ? "before:absolute before:inset-y-2 before:start-0 before:w-[3px] before:rounded-full before:bg-signal-risk" : ""}`}
    >
      <div className={matching ? "contents" : "flex min-h-6 items-center justify-between gap-3"}>
        <span className="min-w-0 truncate text-[15.5px] font-semibold leading-tight text-board-ink" title={name}>{name}</span>
        <span className={`flex shrink-0 items-center gap-1 ${matching ? "board-match-date" : ""}`}>
          <CardDate o={o} late={late} urgent={urgent} />
          {planned && !risk && <PlannedMenu o={o} lecturerOf={lecturerOf} onOpen={onOpen} />}
        </span>
      </div>
      {matching && <div className="board-match-counters"><CardCounters counters={countersOf(o)} o={o} lecturerOf={lecturerOf} onAssign={setAssignId} onOpen={onOpen} /></div>}
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-3 text-[13px] leading-tight text-board-muted">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2.5">
          <InquiryNumber number={o.number} />
          {stuck && <span title={alert.text} className="inline-flex text-signal-risk"><AlertTriangle className="h-3.5 w-3.5" strokeWidth={2.4} role="img" aria-label={alert.text} /></span>}
          <CardIndicators
            contactReview={o.contactReview}
            alert={planned || (o.status === "פרטים אושרו" && missing) ? alert : null}
            signals={matching ? [] : matchSignals(o)}
            followup={history || matching ? null : followupOf(o)}
          />
          {!matching && <CardActions o={history ? { ...o, status: "בוצעה" } : o} lecturerOf={lecturerOf} onOpen={onOpen} onAssign={setAssignId} />}
        </span>
        {o.status === "חדשה" && o.org && o.contact && <span className="min-w-0 truncate" title={`איש קשר: ${o.contact}`}>{o.contact}</span>}
        {missing && <QuickComplete o={o} missing={{ label: "להשלמה", value: missing, short: missingShort(o) }} onOpen={onOpen} />}
        {o.status === "פרטים אושרו" && !missing && <span className="font-semibold text-board-ink">מוכן לבקשות זמינות</span>}
        {lecturer && (
          <LecturerLink lecturerId={o.lecturer} title={`לכרטיס של ${lecturer.name || "המרצה"}`} className="inline-flex min-w-0 items-center gap-1.5">
            <LecturerAvatar lecturer={lecturer} size={26} />
            <span className="truncate">{lecturer.name || "מרצה"}</span>
          </LecturerLink>
        )}
      </div>

      {assignId && (
        <span {...stopProps}>
          <ConfirmationSendDialog opportunity={o} lecturerId={assignId} open onClose={() => setAssignId(null)} onConfirm={() => reload()} />
        </span>
      )}
    </div>
  );
}
