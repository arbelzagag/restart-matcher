import { useState } from "react";
import { Check } from "lucide-react";
import { ConfirmationSendDialog } from "@/components/admin/profile/ConfirmationSendDialog";
import { stopProps } from "./BoardPopover";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { cardLines, cardAlert, followupOf, isUrgentCard, matchSignals, urgencyText } from "@/lib/board-cards";
import { daysUntil } from "@/lib/next-action";
import CardCounters from "./CardCounters";
import CardDate from "./CardDate";
import CardIndicators from "./CardIndicators";
import LecturerLink from "@/components/admin/inquiry/LecturerLink";
import CardActions, { PlannedMenu } from "./CardActions";
import LecturerAvatar from "./LecturerAvatar";

const NONE = "טרם נקבע";
const metaTone = (m) =>
  m.value === NONE ? "text-board-muted"
    : m.tone === "positive" ? (Number(m.value) > 0 ? "text-signal-ok" : "text-board-muted")
    : m.tone === "pref" ? "text-board-pref" : "text-board-ink";

// כרטיס פנייה: מימין שם הלקוח, הנושא ופרטי המרצה והמיקום כשרלוונטיים; משמאל המועד — תאריך ומתחתיו השעה;
// בתחתית מוני הזמינות (בבדיקת זמינות) וחיווי תפעולי ממוקד. urgentSection — הכרטיס בקבוצת ״דחופות״.
// לחיצה על הכרטיס פותחת את הפנייה; כפתורים וחלוניות בתוכו פועלים מהלוח, בלי להיכנס אליה.
export default function BoardCard({ o, history, nameOf, lecturerOf, nameTone, onOpen, urgentSection = false }) {
  const risk = !history && !!o.assignmentAtRisk;
  // שיבוץ מתוך הכרטיס — אותו חלון אישור של מסך הפנייה (מחיר, אישור הלקוח, הודעות).
  const [assignId, setAssignId] = useState(null);
  const { reload } = useOpportunityStore();
  // סיכון מוצג כמצב אחד מלא בתחתית הכרטיס (מי ביטל ומה עושים) — לא כחיווי נוסף.
  const alert = history || risk ? null : cardAlert(o);
  const signals = history ? [] : matchSignals(o);
  // התאמה ושיבוץ (ממתינה לתשובות / לשיבוץ) — כללי הכרטיס: מונים בלבד, בלי כפתורים ובלי טקסט חופשי.
  // מועד שעבר — התאריך עצמו באדום עם משולש, בלי שורה נוספת.
  const matching = !history && !risk && (o.status === "ממתין לתשובות" || o.status === "מרצה נבחר");
  const late = matching && !!o.date && daysUntil(o.date) < 0;
  // דחיפות מוצגת ליד המועד.
  const urgent = !history && !late && isUrgentCard(o) ? urgencyText(o) : null;
  // מסגרת אדומה: שיבוץ בסיכון, או שאף מרצה לא זמין והפנייה תקועה.
  const red = risk || alert?.tone === "risk";
  const lines = cardLines(o, nameOf);
  const pick = (kind) => lines.find((l) => l.kind === kind);
  const topic = pick("topic");
  const counters = lines.filter((l) => l.kind === "counter");
  const actions = <CardActions o={history ? { ...o, status: "בוצעה" } : o} lecturerOf={lecturerOf} onOpen={onOpen} onAssign={setAssignId} />;
  // מתוכננת: תמונת המרצה המשובץ מתחת למועד. הפעולות עוברות לעמודת הטקסט, כדי שהתמונה תשב לצידן ולא תוסיף גובה.
  // כשהמרצה ביטל (שיבוץ בסיכון) אין תמונה — שלא ייראה כאילו הכל תקין.
  const assigned = !history && !risk && o.status === "אושרה" && o.lecturer ? lecturerOf(o.lecturer) : null;
  // ממתינה לשיבוץ: מי אישר — תמונות בתוך המונה ״אישרו״ (CardCounters).
  const meta = lines.filter((l) => l.kind === "meta" && o.status !== "מרצה נבחר");
  const indicators = matching
    ? <CardIndicators o={o} onOpen={onOpen} contactReview={o.contactReview} alert={null} signals={[]} followup={null} />
    : <CardIndicators o={o} onOpen={onOpen} contactReview={o.contactReview} missing={pick("missing")} alert={alert} signals={signals} followup={history ? null : followupOf(o)} />;
  const open = (e) => {
    if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    if (e.type === "keydown") e.preventDefault();
    onOpen();
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`פתיחת הפנייה — ${o.org || o.contact || "פנייה"}`}
      onClick={open}
      onKeyDown={open}
      className={`w-full shrink-0 cursor-pointer rounded-lg border ${red ? "border-signal-risk/50" : "border-board-line"} bg-card px-3.5 py-2.5 text-start transition-all hover:border-board-muted/40 hover:bg-board-page hover:shadow-[0_2px_8px_rgba(18,54,59,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-1`}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className={`truncate text-[15px] font-semibold leading-tight ${nameTone}`}>{o.org || o.contact || "פנייה"}</div>
          {o.number && <div className="mt-0.5 text-[12px] leading-tight text-muted-foreground tabular-nums">פנייה {o.number}</div>}
          {o.status === "חדשה" && o.org && o.contact && (
            <Line label="איש קשר" value={o.contact} className="mt-0.5" />
          )}
          {topic && <Line label={topic.label} value={topic.value} className="mt-1" />}
          {meta.map((m) => (
            // מונה אישורי הזמינות (ממתינה לשיבוץ) — באותה שפה של סרגל המונים: צבע על המספר, התווית והאייקון.
            m.tone === "positive" ? (
              <div key={m.label} className={`mt-0.5 flex items-center gap-1 text-[13px] leading-snug ${metaTone(m)}`}>
                <Check className="h-3 w-3 shrink-0" strokeWidth={2.4} aria-hidden="true" />
                <span className="font-medium">{m.label}</span>
                <span className="text-[14px] font-bold tabular-nums">{m.value}</span>
              </div>
            ) : (
              <Line
                key={m.label}
                label={m.label}
                // שם המרצה המשובץ — קישור לכרטיס המרצה (בלי לפתוח את הפנייה).
                value={m.label === "מרצה" && o.lecturer && m.value !== NONE ? <LecturerLink lecturerId={o.lecturer} title={`לכרטיס של ${m.value}`}>{m.value}</LecturerLink> : m.value}
                valueClass={metaTone(m)}
                className="mt-0.5"
              />
            )
          ))}
          {assigned && indicators}
          {assigned && actions}
        </div>
        <CardDate date={pick("date")} received={pick("received")} urgent={urgent} quiet={urgentSection} late={late}>
          {assigned && (
            <LecturerLink lecturerId={o.lecturer} title={`לכרטיס של ${assigned.name || "המרצה"}`} className="block rounded-full">
              <span className="sr-only">לכרטיס של {assigned.name || "המרצה"}</span>
              <LecturerAvatar lecturer={assigned} size={44} />
            </LecturerLink>
          )}
        </CardDate>
        {!history && !risk && o.status === "אושרה" && <PlannedMenu o={o} lecturerOf={lecturerOf} onOpen={onOpen} />}
      </div>

      {counters.length > 0 && <CardCounters counters={counters} o={o} lecturerOf={lecturerOf} onAssign={setAssignId} onOpen={onOpen} />}

      {!assigned && indicators}

      {!assigned && !matching && actions}
      {assignId && (
        <span {...stopProps}>
          <ConfirmationSendDialog opportunity={o} lecturerId={assignId} open onClose={() => setAssignId(null)} onConfirm={() => reload()} />
        </span>
      )}
    </div>
  );
}

function Line({ label, value, valueClass, className = "" }) {
  return (
    <div className={`flex min-w-0 gap-1.5 text-[13px] leading-snug ${className}`}>
      <span className="shrink-0 text-board-muted">{label}</span>
      <span className={`min-w-0 truncate font-medium ${valueClass || (value === NONE ? "text-board-muted" : "text-board-ink")}`} title={typeof value === "string" ? value : undefined}>
        {value}
      </span>
    </div>
  );
}