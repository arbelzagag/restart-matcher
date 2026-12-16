import { AlertTriangle, MoreHorizontal } from "lucide-react";
import { nextActionOf } from "@/lib/next-action";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { stopProps } from "./BoardPopover";
import { PrefStar } from "./CardCounters";
import PendingDecision from "./PendingDecision";
import { WhatsAppIcon, waDetailsOf } from "./LecturerQuick";

const BTN = "inline-flex min-h-9 items-center rounded-lg px-3 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
const SECONDARY = `${BTN} border border-board-line bg-card text-board-ink hover:bg-secondary`;
const DANGER = `${BTN} bg-signal-risk text-white hover:bg-signal-risk/90`;

// פעולות מהלוח, לפי השלב — רק מה שאפשר להחליט בלי להיכנס לפנייה. כל השאר נפתח בתוך הפנייה.
export default function CardActions({ o, lecturerOf, onOpen }) {
  const next = nextActionOf(o);
  const allDeclined = next?.action === "בחירת מועמדים נוספים";

  if (o.assignmentAtRisk) return <RiskActions o={o} lecturerOf={lecturerOf} onOpen={onOpen} />;
  if ((o.status === "ממתין לתשובות" || o.status === "מרצה נבחר") && allDeclined) {
    return (
      <Row>
        <span className="text-[12.5px] font-semibold text-board-muted">כולם סירבו</span>
        <button type="button" onClick={onOpen} className={SECONDARY}>לבחירת מרצים בפנייה ←</button>
      </Row>
    );
  }
  if (o.status === "מרצה נבחר") return <ApprovedLine o={o} lecturerOf={lecturerOf} />;
  if (o.status === "בוצעה") return <FeedbackActions />;
  return null;
}

function Row({ children }) {
  return <div className="mt-2 flex flex-wrap items-center gap-2" {...stopProps}>{children}</div>;
}

// שיבוץ בסיכון: מצב אחד ברור — מי ביטל, וואטסאפ מהיר אליו, והחלפת מרצה בתוך הפנייה.
function RiskActions({ o, lecturerOf, onOpen }) {
  const lecturer = lecturerOf(o.lecturer);
  return (
    <>
      <div className="mt-2 flex items-center gap-1 text-[13px] font-bold text-signal-risk">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} aria-hidden="true" />
        מרצה ביטל{lecturer?.name ? ` · ${lecturer.name}` : ""}
      </div>
      <Row>
        <button type="button" onClick={onOpen} className={DANGER}>החלפת מרצה ←</button>
        {lecturer && <WhatsAppIcon lecturer={lecturer} details={waDetailsOf(o)} />}
      </Row>
    </>
  );
}

// ממתינה לשיבוץ: מי אישר (★ = העדפת הלקוח), ומרצה מועדף שעוד לא אישר — בשורה נפרדת.
function ApprovedLine({ o, lecturerOf }) {
  const preferred = new Set(o.preferred || []);
  const live = (o.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled");
  const approved = live
    .filter((r) => r.status === "approved" && !r.openDate)
    .sort((a, b) => Number(preferred.has(b.lecturerId)) - Number(preferred.has(a.lecturerId)));
  const prefOpen = live.filter((r) => preferred.has(r.lecturerId) && r.status !== "approved");
  if (!approved.length && !prefOpen.length) return null;
  const name = (id) => lecturerOf(id)?.name || "מרצה";
  return (
    <div className="mt-2 space-y-1">
      {approved.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[12.5px] text-board-muted">אישרו:</span>
          {approved.map((r) => (
            <span key={r.id} className="inline-flex items-center gap-1 rounded-full border border-signal-ok/30 bg-signal-ok-soft px-2.5 py-0.5 text-[12.5px] font-bold text-signal-ok">
              {preferred.has(r.lecturerId) && <PrefStar />}
              {name(r.lecturerId)}
            </span>
          ))}
        </div>
      )}
      {prefOpen.map((r) => (
        <div key={r.id} className="flex items-center gap-1 text-[12.5px] font-semibold text-board-muted">
          <PrefStar />
          {name(r.lecturerId)} · {r.status === "declined" ? "סירב/ה" : "אין תשובה עדיין"}
        </div>
      ))}
    </div>
  );
}

// הרצאות שהתקיימו — כפתורים שמורים למעקב המשוב, עד שיוחלט איך הוא עובד.
function FeedbackActions() {
  return (
    <Row>
      <PendingDecision
        title="בקשת משוב מהלקוח"
        open={["איך נשלח הטופס (מייל / וואטסאפ)", "מתי נשלח, ואם אוטומטית", "איך נראה טופס המשוב ללקוח"]}
        trigger={<button type="button" className={SECONDARY}>בקשת משוב</button>}
      />
      <PendingDecision
        title="קריאת המשוב"
        open={["איפה ניר קורא את המשוב", "מתי ההרצאה יוצאת מהלוח אחרי הקריאה"]}
        trigger={<button type="button" className={SECONDARY}>קריאת המשוב</button>}
      />
    </Row>
  );
}

// ⋯ בהרצאה מתוכננת: השינויים עצמם נעשים בתוך הפנייה — כאן רק הדרך המהירה אליהם.
export function PlannedMenu({ onOpen }) {
  const items = ["שינוי מועד", "עריכת פרטים", "ביטול ההרצאה"];
  return (
    <span {...stopProps}>
      <DropdownMenu dir="rtl">
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="פעולות נוספות"
            title="פעולות נוספות"
            className="grid h-8 w-8 place-items-center rounded-lg text-board-muted transition-colors hover:bg-secondary hover:text-board-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48" {...stopProps}>
          <DropdownMenuLabel className="text-[12.5px] text-board-muted">שינוי בהרצאה</DropdownMenuLabel>
          {items.map((label) => (
            <DropdownMenuItem key={label} onSelect={onOpen} className="justify-between text-[13.5px]">
              {label}
              <span className="text-[12px] text-board-muted">לפנייה ←</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
}
