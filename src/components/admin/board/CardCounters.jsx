import { CalendarClock, Check, Hourglass, Send, Star, X } from "lucide-react";
import { SIGNAL } from "@/lib/signal-tones";
import { sentNote } from "@/lib/board-cards";
import BoardPopover, { PopoverRow, stopProps } from "./BoardPopover";
import { ReminderBell, WhatsAppIcon, waDetailsOf } from "./LecturerQuick";
import LecturerLink from "@/components/admin/inquiry/LecturerLink";
import LecturerAvatar from "./LecturerAvatar";
import ApprovedFace from "./ApprovedFace";

// מוני תשובות הזמינות — צבע רק למה שמשמעותי להחלטה: אישרו ירוק, סירבו אדום מעודן.
// נשלחו (סך הכול) בצבע הטקסט, ממתינים באפור שקט — המתנה אינה בעיה. מועד חלופי כחול. אפס — אפור בהיר.
// הצבע חל על המספר, התווית והאייקון בלבד; רקע הסרגל נשאר אחיד.
// מונה שאינו אפס נפתח בלחיצה לחלונית בצבע שלו, עם שמות המרצים — בלי להיכנס לפנייה.
const TONE = {
  sent: { cls: "text-board-ink", icon: Send, head: "bg-secondary text-board-ink", title: "נשלחה בקשה" },
  positive: { cls: SIGNAL.ok, icon: Check, head: "bg-signal-ok-soft text-signal-ok", title: "אישרו זמינות" },
  negative: { cls: SIGNAL.declined, icon: X, head: "bg-signal-declined/10 text-signal-declined", title: "סירבו" },
  waiting: { cls: SIGNAL.wait, icon: Hourglass, head: "bg-signal-wait-soft text-signal-wait", title: "ממתינים לתשובה" },
  alt: { cls: SIGNAL.alt, icon: CalendarClock, head: "bg-signal-alt-soft text-signal-alt", title: "הציעו מועד חלופי" },
};

// חיווי מצב שקט בשורה אחת עם השם: נקודה קטנה + מילה קצרה בצבע הסיווג.
const STATUS_MARK = {
  approved: { text: "אישור", cls: "text-signal-ok", dot: "bg-signal-ok" },
  declined: { text: "אין זמינות", cls: "text-signal-declined", dot: "bg-signal-declined" },
  pending: { text: "בהמתנה", cls: "text-signal-wait", dot: "bg-signal-wait/60" },
};

function StatusMark({ status }) {
  const m = STATUS_MARK[status];
  if (!m) return null;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium ${m.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} aria-hidden="true" />
      {m.text}
    </span>
  );
}
const live = (o) => (o.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled");
// אותה חלוקה כמו מוני הכרטיס: ״מעוניין/ת״ במועד פתוח נספר בנשלחו בלבד.
const ROWS = {
  sent: (o) => live(o),
  positive: (o) => live(o).filter((r) => r.status === "approved" && !r.openDate),
  negative: (o) => live(o).filter((r) => r.status === "declined"),
  waiting: (o) => live(o).filter((r) => r.status === "pending"),
  alt: (o) => live(o).filter((r) => r.status === "approved" && r.openDate),
};

export default function CardCounters({ counters, o, lecturerOf, onAssign, onOpen }) {
  return (
    <div className="mt-2 grid auto-cols-fr grid-flow-col gap-1 rounded-md bg-secondary/50 px-1 py-1" {...stopProps}>
      {counters.map((c) => {
        const tone = TONE[c.tone] || TONE.sent;
        const Icon = tone.icon;
        const n = Number(c.value);
        const body = (
          <>
            <span className={`${TOP_ROW} text-[17px] font-bold leading-none tabular-nums`}>{c.value}</span>
            <span className="inline-flex min-w-0 items-center gap-1 text-[11.5px] font-medium leading-none">
              <Icon className="h-3 w-3 shrink-0" strokeWidth={2.4} aria-hidden="true" />
              <span className="truncate">{c.label}</span>
            </span>
          </>
        );
        // אישרו — תמונות המרצים במקום המספר (עד 3, ואז +N). ריחוף על תמונה: שם, התאמה ושיבוץ.
        if (n && o && c.tone === "positive") return <ApprovedFaces key={c.label} o={o} label={c.label} tone={tone} lecturerOf={lecturerOf} onAssign={onAssign} onOpen={onOpen} />;
        if (!n || !o || !ROWS[c.tone]) {
          return (
            <div key={c.label} className={`flex min-w-0 flex-col items-center gap-1 py-0.5 ${n ? tone.cls : "text-board-muted/70"}`}>
              {body}
            </div>
          );
        }
        return (
          <BoardPopover
            key={c.label}
            title={`${tone.title} · ${n}`}
            headClass={tone.head}
            trigger={
              <button
                type="button"
                aria-label={`${c.label}: ${n} — הצגת המרצים`}
                className={`flex min-w-0 flex-col items-center gap-1 rounded py-0.5 transition-colors hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${tone.cls}`}
              >
                {body}
              </button>
            }
          >
            <LecturerRows o={o} kind={c.tone} lecturerOf={lecturerOf} onAssign={onAssign} />
          </BoardPopover>
        );
      })}
    </div>
  );
}

// שורה עליונה בגובה קבוע לכל המונים — מספר או תמונות — כדי שכל התוויות יישבו על אותו קו.
const TOP_ROW = "flex h-8 items-center justify-center";
const FACE_SIZE = 30;
const MAX_FACES = 3;
function ApprovedFaces({ o, label, tone, lecturerOf, onAssign, onOpen }) {
  const Icon = tone.icon;
  const preferred = new Set(o.preferred || []);
  const rows = ROWS.positive(o).sort((a, b) => Number(preferred.has(b.lecturerId)) - Number(preferred.has(a.lecturerId)));
  const more = rows.length - MAX_FACES;
  return (
    <div className={`flex min-w-0 flex-col items-center gap-1 py-0.5 ${tone.cls}`}>
      <span className={TOP_ROW}>
        {rows.slice(0, MAX_FACES).map((r, i) => (
          <span key={r.id} className={`flex rounded-full ring-2 ring-card ${i ? "-ms-2" : ""}`}>
            <ApprovedFace o={o} invite={r} lecturer={lecturerOf(r.lecturerId)} preferred={preferred.has(r.lecturerId)} onAssign={onAssign} onOpen={onOpen} size={FACE_SIZE} />
          </span>
        ))}
        {more > 0 && <span className="ms-1 text-[12px] font-bold tabular-nums">+{more}</span>}
      </span>
      <span className="inline-flex min-w-0 items-center gap-1 text-[11.5px] font-medium leading-none">
        <Icon className="h-3 w-3 shrink-0" strokeWidth={2.4} aria-hidden="true" />
        <span className="truncate">{label}</span>
      </span>
    </div>
  );
}

// רשימת המרצים בחלונית של מונה. ★ = העדפת הלקוח. באישרו — שיבוץ (חלון האישור הקיים); בממתינים — וואטסאפ ותזכורת.
function LecturerRows({ o, kind, lecturerOf, onAssign }) {
  const preferred = new Set(o.preferred || []);
  const rows = ROWS[kind](o).sort((a, b) => Number(preferred.has(b.lecturerId)) - Number(preferred.has(a.lecturerId)));
  return rows.map((r) => {
    const lecturer = lecturerOf(r.lecturerId) || { name: "מרצה" };
    return (
      <PopoverRow
        key={r.id}
        name={
          <span className="inline-flex items-center gap-1.5">
            <LecturerAvatar lecturer={lecturer} />
            <LecturerLink lecturerId={lecturer.id} title={`לכרטיס של ${lecturer.name}`}>{lecturer.name}</LecturerLink>
            {preferred.has(r.lecturerId) && <PrefStar />}
          </span>
        }
        note={kind === "sent" ? null : r.altDate ? "הצעת מועד חלופי" : kind === "waiting" ? <SentNote sentAt={r.sentAt} /> : null}
      >
        {kind === "sent" && <StatusMark status={r.status} />}
        {kind === "positive" && onAssign && (
          <button
            type="button"
            onClick={() => onAssign(r.lecturerId)}
            className="inline-flex min-h-8 items-center rounded-lg bg-primary px-3 text-[12.5px] font-bold text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            שיבוץ
          </button>
        )}
        {kind === "waiting" && (
          <span className="flex items-center">
            <WhatsAppIcon lecturer={lecturer} details={waDetailsOf(o)} />
            <ReminderBell lecturer={lecturer} opportunityId={o.id} />
          </span>
        )}
      </PopoverRow>
    );
  });
}

// ממתינים: מתי נשלחה הבקשה. 3 ימים ומעלה — בגוון ההמתנה, כדי שיהיה ברור למי כדאי להזכיר.
function SentNote({ sentAt }) {
  const n = sentNote(sentAt);
  if (!n) return null;
  return <span className={n.late ? SIGNAL.pending : undefined}>{n.text}</span>;
}

// העדפת הלקוח — כוכב בלבד; הנוסח המלא בריחוף ולקורא מסך.
export function PrefStar() {
  return (
    <span title="העדפת הלקוח" className="inline-flex text-board-pref">
      <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
      <span className="sr-only">העדפת הלקוח</span>
    </span>
  );
}