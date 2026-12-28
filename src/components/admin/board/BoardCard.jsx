import InquiryNumber from "@/components/admin/InquiryNumber";
import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { ConfirmationSendDialog } from "@/components/admin/profile/ConfirmationSendDialog";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { cardAlert, countersOf, followupOf, isUrgentCard, matchSignals, matchTags, missingShort, missingText, STALE_DAYS, staleDaysOf, urgencyText } from "@/lib/board-cards";
import { daysUntil } from "@/lib/next-action";
import LecturerLink from "@/components/admin/inquiry/LecturerLink";
import { stopProps } from "./BoardPopover";
import CardCounters, { CounterTag } from "./CardCounters";
import CardDate, { ReceivedAge } from "./CardDate";
import CardIndicators from "./CardIndicators";
import CardActions, { HeldMenu, PlannedMenu } from "./CardActions";
import LecturerAvatar from "./LecturerAvatar";
import OrgQuick from "./OrgQuick";
import QuickComplete from "./QuickComplete";

const MATCHING = ["ממתין לתשובות", "מרצה נבחר"];

// פנייה בלוח — שלוש עמודות קבועות, זהות בכל השלבים: שם הלקוח ומתחתיו המספר והחיוויים · הפרט החשוב באותו שלב (מה להשלים · מוני התשובות · המרצה) · המועד.
// בפנייה חדשה הפרט הוא מתי התקבלה. במסך צר — שם מול מועד, ומספר מול הפרט (board-row ב־index.css).
// לחיצה על הכרטיס פותחת את הפנייה; כפתורים וחלוניות בתוכו פועלים מהלוח, בלי להיכנס אליה.
// הרצאה שהתקיימה: המרצה מוביל, ומתחתיו מספר הפנייה — באותו מקום כמו בכל שלב — ואחריו הארגון.
export default function BoardCard({ o, history, lecturerOf, onOpen, onLog, touches }) {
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
  const late = !history && !planned && !!o.date && daysUntil(o.date) < 0;
  const urgent = !history && !late && isUrgentCard(o) ? urgencyText(o) : null;
  const lecturer = (history || planned) && !risk && o.lecturer ? lecturerOf(o.lecturer) : null;
  // בלי פרט בעמודה האמצעית (שיבוץ בסיכון, הרצאה שהתקיימה) — החיוויים נמשכים אליה.
  const plain = risk || history;
  const name = o.org || o.contact || "פנייה";
  const held = history && !!lecturer;
  const tags = matching ? matchTags(o) : [];
  const followup = history || matching ? null : followupOf(o);
  // ״עומדת N ימים״ — טקסט קטן ואפור, בלי רקע, צבע או הדגשה (צבע שמור לשלבים ולתשובות); ההסבר המלא בריחוף. כהה יותר כשעבר פי שניים מהזמן הסביר.
  // סימון אחד בשורה: הפרטים האחרים (הצעת מועד, איש קשר לבדיקה, מעקב שהגיע) כבר אומרים מה לעשות.
  const stale = history || risk || !touches || tags.length || stuck || o.contactReview || followup ? 0 : staleDaysOf(o, touches[o.id]);
  // פנייה חדשה שלא טופלה מאז שהתקבלה: ״לפני 6 ימים״ כבר אומר את זה, ולכן מדגישים אותו ולא כותבים פעמיים.
  const untouched = o.status === "חדשה" && stale > 0 && stale === staleDaysOf(o);
  const orgName = <OrgQuick o={o} name={name} onLog={onLog} />;
  // כלל קבוע: סימון (פעמון, אזהרה) לעולם לא מזיז את מה שלצידו. כשיש בשורה כפתורים הוא עובר לסוף שם הארגון, והם נשארים במקומם.
  const withButtons = planned && !risk && !!o.date && daysUntil(o.date) <= 0;
  const indicators = (
    <CardIndicators
      contactReview={o.contactReview}
      alert={planned || (o.status === "פרטים אושרו" && missing) ? alert : null}
      signals={matching ? [] : matchSignals(o)}
      followup={followup}
      compact={withButtons}
    />
  );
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
      <span className={`board-row-name font-semibold leading-snug text-board-ink ${held ? "text-[15.5px]" : "text-[14.5px]"}`}>
        {held ? <LecturerLink lecturerId={o.lecturer} title={`לכרטיס של ${lecturer.name || "המרצה"}`} className="flex min-w-0 items-center gap-2"><LecturerAvatar lecturer={lecturer} size={28} className="-my-1" /><span className="truncate">{lecturer.name || "מרצה"}</span></LecturerLink> : withButtons ? <span className="flex min-w-0 items-center gap-2">{orgName}<span className="shrink-0 text-[12.5px] font-normal">{indicators}</span></span> : orgName}
      </span>
      <span className="board-row-date flex items-center justify-end gap-0.5">
        <CardDate o={o} late={late} urgent={urgent} />
        {planned && (risk ? <span aria-hidden="true" className="w-[18px]" /> : <PlannedMenu o={o} lecturerOf={lecturerOf} onOpen={onOpen} />)}
        {history && <HeldMenu />}
      </span>
      <span className="board-row-meta flex min-w-0 items-center gap-x-2.5 text-[12.5px] leading-tight text-board-muted">
        <InquiryNumber number={o.number} />
        {held && orgName}
        {tags.map((t) => <CounterTag key={t.tone} tag={t} o={o} lecturerOf={lecturerOf} onOpen={onOpen} />)}
        {stale > 0 && !untouched && (
          <span title={`${stale} ימים בלי טיפול: לא תועד קשר עם הלקוח ולא השתנה דבר בפנייה`} className={`whitespace-nowrap text-[12px] ${stale >= 2 * STALE_DAYS[o.status] ? "text-board-ink" : ""}`}>
            עומדת {stale === 2 ? "יומיים" : `${stale} ימים`}
          </span>
        )}
        {stuck && <span title={alert.text} className="inline-flex text-signal-risk"><AlertTriangle className="h-3.5 w-3.5" strokeWidth={2.4} role="img" aria-label={alert.text} /></span>}
        {!withButtons && indicators}
        {!matching && <CardActions o={history ? { ...o, status: "בוצעה" } : o} lecturerOf={lecturerOf} onOpen={onOpen} onAssign={setAssignId} />}
      </span>
      <span className="board-row-side flex min-w-0 items-center text-[13px] leading-tight text-board-muted">
        {matching && <CardCounters counters={countersOf(o)} o={o} lecturerOf={lecturerOf} onAssign={setAssignId} onOpen={onOpen} />}
        {o.status === "חדשה" && !history && !risk && <ReceivedAge o={o} untouched={untouched} />}
        {missing && <QuickComplete o={o} missing={{ label: "להשלמה", value: missing, short: missingShort(o) }} onOpen={onOpen} />}
        {o.status === "פרטים אושרו" && !missing && <span className="board-side-text text-board-ink">מוכן לבקשות זמינות</span>}
        {lecturer && !held && (
          <LecturerLink lecturerId={o.lecturer} title={`לכרטיס של ${lecturer.name || "המרצה"}`} className="board-side-lecturer inline-flex min-w-0 items-center gap-2">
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
