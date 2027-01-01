import { useState } from "react";
import { AlertTriangle, MoreHorizontal, Star } from "lucide-react";
import { nextActionOf, daysUntil } from "@/lib/next-action";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import BoardPopover, { PopoverRow, stopProps } from "./BoardPopover";
import { PrefStar } from "./CardCounters";
import ApprovedFace from "./ApprovedFace";
import { WhatsAppIcon, waDetailsOf } from "./LecturerQuick";
import { useBoardActions } from "./useBoardActions";
import { FeedbackDialog, FeedbackSendButtons, Stars } from "@/components/admin/inquiry/FeedbackSection";
import { useOpportunityStore } from "@/lib/opportunityStore";

const BTN = "inline-flex min-h-6 whitespace-nowrap items-center rounded-md px-2.5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50";
const PRIMARY = `${BTN} bg-primary text-primary-foreground hover:bg-primary/90`;
const SECONDARY = `${BTN} border border-board-line bg-card text-board-ink hover:bg-secondary`;
const QUIET = "block min-h-9 w-full px-3 text-start text-[13.5px] text-board-ink transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40";
const MORE = "board-more -me-1.5 grid h-6 w-6 place-items-center rounded-lg text-board-muted transition-colors hover:bg-secondary hover:text-board-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
// כפתורים בתוך שורה בלוח: קטנים ורכים, כדי שלא יבלטו יותר משם הלקוח.
const SMALL = "inline-flex min-h-6 items-center whitespace-nowrap rounded-md px-2 text-[12.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
const DANGER = `${BTN} bg-signal-risk text-white hover:bg-signal-risk/90`;

// פעולות מהלוח, לפי השלב — רק מה שאפשר להחליט בלי להיכנס לפנייה. כל השאר נפתח בתוך הפנייה.
export default function CardActions({ o, lecturerOf, onOpen, onAssign }) {
  const next = nextActionOf(o);
  const allDeclined = next?.action === "בחירת מועמדים נוספים";

  if (o.assignmentAtRisk) return <RiskActions o={o} lecturerOf={lecturerOf} onOpen={onOpen} />;
  if ((o.status === "ממתין לתשובות" || o.status === "מרצה נבחר") && allDeclined) {
    return (
      <Row>
        <button type="button" onClick={onOpen} className={SECONDARY}>לבחירת מרצים בפנייה ←</button>
      </Row>
    );
  }
  if (o.status === "מרצה נבחר") return <ApprovedLine o={o} lecturerOf={lecturerOf} onAssign={onAssign} onOpen={onOpen} />;
  if (o.status === "אושרה" && daysUntil(o.date) <= 0) return <HeldActions o={o} />;
  return null;
}

function Row({ children }) {
  return <div className="flex items-center gap-1.5" {...stopProps}>{children}</div>;
}

// שיבוץ בסיכון: מצב אחד ברור — מי ביטל, וואטסאפ מהיר אליו, והחלפת מרצה בתוך הפנייה.
function RiskActions({ o, lecturerOf, onOpen }) {
  const lecturer = lecturerOf(o.lecturer);
  return (
    <>
      <div className="flex min-w-0 items-center gap-1 text-[13px] font-bold text-signal-risk">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} aria-hidden="true" />
        <span className="truncate" title={lecturer?.name}>מרצה ביטל{lecturer?.name ? ` · ${lecturer.name}` : ""}</span>
      </div>
      <Row>
        <button type="button" onClick={onOpen} className={DANGER}>החלפת מרצה ←</button>
        {lecturer && <WhatsAppIcon lecturer={lecturer} details={waDetailsOf(o)} />}
      </Row>
    </>
  );
}

// ממתינה לשיבוץ: תמונות המרצים שאישרו, העדפת הלקוח ראשונה (★). השם, ההתאמה והשיבוץ — בחלונית בריחוף (ApprovedFace).
// מרצה מועדף שעוד לא אישר — בשורה נפרדת.
function ApprovedLine({ o, lecturerOf, onAssign, onOpen }) {
  const preferred = new Set(o.preferred || []);
  const live = (o.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled");
  const approved = live
    .filter((r) => r.status === "approved" && !r.openDate)
    .sort((a, b) => Number(preferred.has(b.lecturerId)) - Number(preferred.has(a.lecturerId)));
  const prefOpen = live.filter((r) => preferred.has(r.lecturerId) && r.status !== "approved");
  if (!approved.length && !prefOpen.length) return null;
  const name = (id) => lecturerOf(id)?.name || "מרצה";
  return (
    <div className="mt-2 space-y-1" {...stopProps}>
      {approved.length > 0 && (
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[12.5px] text-board-muted">אישרו:</span>
          {approved.map((r) => (
            <ApprovedFace
              key={r.id}
              o={o}
              invite={r}
              lecturer={lecturerOf(r.lecturerId)}
              preferred={preferred.has(r.lecturerId)}
              onAssign={onAssign}
              onOpen={onOpen}
            />
          ))}
        </div>
      )}
      {prefOpen.map((r) => (
        <div key={r.id} className="flex items-center gap-1 text-[12.5px] font-semibold text-board-muted">
          <PrefStar />
          {name(r.lecturerId)} · {r.status === "declined" ? "אין זמינות" : "אין תשובה עדיין"}
        </div>
      ))}
    </div>
  );
}

const NOT_HELD = [
  { key: "client_cancelled", label: "הלקוח ביטל" },
  { key: "lecturer_cancelled", label: "המרצה ביטל" },
  { key: "other", label: "אחר" },
];

// המועד עבר: שתי תוצאות בלבד. התקיימה — עם מספר משתתפים; לא התקיימה — עם סיבה קצרה.
function HeldActions({ o }) {
  const { markHeld, markNotHeld } = useBoardActions();
  const [count, setCount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const n = Number(count);
  const valid = count !== "" && Number.isInteger(n) && n >= 0;
  const save = async (fn) => {
    setBusy(true);
    setError("");
    const res = await fn();
    setBusy(false);
    if (!res.ok) setError(res.error || "");
  };
  return (
    <Row>
      <BoardPopover
        title="ההרצאה התקיימה"
        headClass="bg-signal-ok-soft text-signal-ok"
        width="w-64"
        trigger={<button type="button" className={`${SMALL} bg-primary/10 text-primary hover:bg-primary/20`}>התקיימה</button>}
      >
        <form
          className="space-y-2 px-3 py-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) save(() => markHeld(o, n));
          }}
        >
          <label className="block text-[13px] font-semibold text-board-ink" htmlFor={`attendees-${o.id}`}>מספר משתתפים בפועל</label>
          <div className="flex gap-2">
            <input
              id={`attendees-${o.id}`}
              type="number"
              inputMode="numeric"
              min={0}
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="h-9 w-full min-w-0 rounded-lg border border-border bg-card px-2.5 text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            />
            <button type="submit" disabled={!valid || busy} className={PRIMARY}>{busy ? "שומר…" : "שמירה"}</button>
          </div>
          {error && <p role="alert" className="text-[12.5px] font-semibold text-signal-urgent">{error}</p>}
        </form>
      </BoardPopover>
      <BoardPopover
        title="למה לא התקיימה?"
        headClass="bg-secondary text-board-ink"
        width="w-56"
        trigger={<button type="button" className={`${SMALL} text-board-muted hover:bg-secondary hover:text-board-ink`}>לא התקיימה</button>}
      >
        {NOT_HELD.map((r) => (
          <PopoverRow key={r.key} name={r.label}>
            <button type="button" disabled={busy} onClick={() => save(() => markNotHeld(o, r.key))} className={SECONDARY}>בחירה</button>
          </PopoverRow>
        ))}
        {error && <p role="alert" className="px-3 py-2 text-[12.5px] font-semibold text-signal-urgent">{error}</p>}
      </BoardPopover>
    </Row>
  );
}

// ⋯ בהרצאה שהתקיימה: שליחת טופס המשוב ללקוח, וקריאת המשוב שחזר. משוב חדש — כוכב צבעוני במקום ⋯, עד שמסמנים שנקרא.
// הרצאה שלא התקיימה — בלי משוב (המקום נשמר, כדי שהתאריכים יישארו מיושרים).
const FEEDBACK_SENT = { whatsapp: "הטופס נשלח בוואטסאפ", email: "הטופס נשלח במייל" };
const shortDay = (iso) => (iso ? new Date(iso).toLocaleDateString("he-IL", { day: "2-digit", month: "2-digit" }) : "");
export function HeldMenu({ o }) {
  const { reload } = useOpportunityStore();
  const [reading, setReading] = useState(false);
  if (o.opStatus !== "completed") return <span aria-hidden="true" className="w-[18px]" />;
  const fb = o.feedback || { state: "none" };
  const isNew = fb.state === "received";
  const received = isNew || fb.state === "read";
  const label = isNew ? "משוב חדש מהלקוח" : "משוב הלקוח";
  return (
    <span {...stopProps}>
      <BoardPopover
        title={label}
        headClass="bg-secondary text-board-ink"
        width="w-64"
        align="end"
        trigger={
          // board-more מסתיר את הכפתור עד מעבר עכבר. משוב חדש נראה תמיד.
          <button type="button" aria-label={label} title={label} className={isNew ? MORE.replace("board-more ", "") : MORE}>
            {isNew ? <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" /> : <MoreHorizontal className="h-4 w-4" aria-hidden="true" />}
          </button>
        }
      >
        {received ? (
          <button type="button" onClick={() => setReading(true)} className={`${QUIET} flex items-center justify-between gap-2`}>
            קריאת המשוב
            <Stars value={fb.rating || 0} size="h-3.5 w-3.5" />
          </button>
        ) : (
          <div className="space-y-1.5 px-3 py-2.5">
            <p className="text-[12.5px] text-board-muted">
              {fb.state === "sent"
                ? `${FEEDBACK_SENT[fb.channel] || "הקישור לטופס הועתק"} ב-${shortDay(fb.sentAt)}, וממתין ללקוח`
                : "איך לשלוח ללקוח את טופס המשוב?"}
            </p>
            <FeedbackSendButtons opportunityId={o.id} f={fb.state === "sent" ? { sentAt: fb.sentAt } : null} onSent={() => reload()} compact />
          </div>
        )}
      </BoardPopover>
      {reading && <FeedbackDialog open onOpenChange={setReading} opportunityId={o.id} title={o.org || o.title} onRead={() => reload()} />}
    </span>
  );
}

// ⋯ בהרצאה מתוכננת. ״המרצה ביטל״ נרשם מהלוח (אחרי אישור), גם כשהמרצה הודיע בטלפון;
// שאר השינויים נעשים בתוך הפנייה — כאן רק הדרך המהירה אליהם.
export function PlannedMenu({ o, lecturerOf, onOpen }) {
  const { markLecturerCancelled } = useBoardActions();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const name = lecturerOf(o.lecturer)?.name || "המרצה";
  const items = ["שינוי מועד", "עריכת פרטים", "ביטול ההרצאה"];
  return (
    <span {...stopProps}>
      <DropdownMenu dir="rtl">
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="פעולות נוספות"
            title="פעולות נוספות"
            className={MORE}
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52" {...stopProps}>
          <DropdownMenuLabel className="text-[12.5px] text-board-muted">שינוי בהרצאה</DropdownMenuLabel>
          {o.lecturer && (
            <DropdownMenuItem onSelect={() => setConfirm(true)} className="text-[13.5px] font-semibold text-signal-risk focus:text-signal-risk">
              המרצה ביטל
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {items.map((label) => (
            <DropdownMenuItem key={label} onSelect={onOpen} className="justify-between text-[13.5px]">
              {label}
              <span className="text-[12px] text-board-muted">לפנייה ←</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={(v) => !busy && setConfirm(v)}>
        <AlertDialogContent dir="rtl" {...stopProps}>
          <AlertDialogHeader className="text-right sm:text-right">
            <AlertDialogTitle>לסמן ביטול של {name}?</AlertDialogTitle>
            <AlertDialogDescription>
              ההרצאה תסומן ״בסיכון״, כאילו המרצה עדכן באפליקציה. המרצה לא יוסר מההרצאה — את ההחלפה עושים בתוך הפנייה.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-start">
            <AlertDialogAction
              disabled={busy}
              className="bg-signal-risk text-white hover:bg-signal-risk/90"
              onClick={async (e) => {
                e.preventDefault();
                setBusy(true);
                const res = await markLecturerCancelled(o);
                setBusy(false);
                if (res.ok) setConfirm(false);
              }}
            >
              {busy ? "שומר…" : "כן, המרצה ביטל"}
            </AlertDialogAction>
            <AlertDialogCancel disabled={busy}>חזרה</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </span>
  );
}
