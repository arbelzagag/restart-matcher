import { ArrowLeftRight, Star } from "lucide-react";
import { SIGNAL } from "@/lib/signal-tones";
import { sentNote } from "@/lib/board-cards";
import BoardPopover, { PopoverRow, stopProps } from "./BoardPopover";
import { ReminderBell, WhatsAppIcon, waDetailsOf } from "./LecturerQuick";
import LecturerLink from "@/components/admin/inquiry/LecturerLink";
import LecturerAvatar from "./LecturerAvatar";
import ApprovedFace from "./ApprovedFace";

// מוני תשובות הזמינות — צבע רק למה שמשמעותי להחלטה: אישרו ירוק, סירבו אדום מעודן.
// נשלחו (סך הכול) בצבע הטקסט, ממתינים באפור שקט — המתנה אינה בעיה. מועד חלופי כחול. אפס — אפור בהיר.
// הצבע חל על המספר והתווית בלבד; רקע הסרגל נשאר אחיד.
// מונה שאינו אפס נפתח בלחיצה לחלונית בצבע שלו, עם שמות המרצים — בלי להיכנס לפנייה.
const TONE = {
  sent: { cls: "text-board-ink", head: "bg-secondary text-board-ink", title: "נשלחה בקשה" },
  positive: { cls: SIGNAL.ok, head: "bg-signal-ok-soft text-signal-ok", title: "אישרו זמינות" },
  negative: { cls: SIGNAL.declined, head: "bg-signal-declined/10 text-signal-declined", title: "סירבו" },
  waiting: { cls: SIGNAL.wait, head: "bg-signal-wait-soft text-signal-wait", title: "ממתינים לתשובה" },
  alt: { cls: SIGNAL.alt, head: "bg-signal-alt-soft text-signal-alt", title: "הציעו מועד אחר" },
  interested: { cls: SIGNAL.alt, head: "bg-signal-alt-soft text-signal-alt", title: "מעוניינים, המועד עוד פתוח" },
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
  negative: (o) => live(o).filter((r) => r.status === "declined" && !r.altDate),
  waiting: (o) => live(o).filter((r) => r.status === "pending"),
  alt: (o) => live(o).filter((r) => r.status === "declined" && r.altDate),
  interested: (o) => live(o).filter((r) => r.status === "approved" && r.openDate),
};

// המונים קבועים בכל שלב ותמיד באותו סדר ובאותו מקום, ממורכזים מתחת לכותרת העמודה (LANE_COLUMNS). אפס — מקום ריק: עין שמחפשת מספרים רואה רק את מה שקיים.
// במסך צר אין שורת כותרות, ולכן השם כתוב מתחת לכל מספר.
export default function CardCounters({ counters, o, lecturerOf, onAssign, onOpen }) {
  return (
    <div className="board-counters w-full items-center" {...stopProps}>
      {counters.map((c) => {
        const tone = TONE[c.tone];
        const n = Number(c.value);
        // אישרו — תמונות המרצים במקום המספר (עד 3, ואז +N). ריחוף על תמונה: שם, התאמה ושיבוץ.
        if (n && c.tone === "positive") return <ApprovedFaces key={c.label} o={o} label={c.label} tone={tone} lecturerOf={lecturerOf} onAssign={onAssign} onOpen={onOpen} />;
        // ממתינים: ★ קטן כשמרצה שהלקוח ביקש עוד לא ענה. מעל פינת המספר — המספר לא זז.
        const prefWaiting = c.tone === "waiting" && ROWS.waiting(o).some((r) => (o.preferred || []).includes(r.lecturerId));
        const body = (
          <>
            <span className={`relative text-[15px] leading-none tabular-nums font-semibold ${c.tone === "alt" ? "rounded-full bg-signal-alt-soft px-2.5 py-1" : ""}`}>
              {n}
              {prefWaiting && (
                <span title="מרצה שהלקוח ביקש עוד לא ענה" className="absolute -top-1.5 start-full ms-0.5 inline-flex text-board-pref">
                  <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                  <span className="sr-only">כולל מרצה שהלקוח ביקש</span>
                </span>
              )}
            </span>
            <span className="board-col-label text-[12px] leading-none">{c.label}</span>
          </>
        );
        if (!n) return <div key={c.label} className={CELL}><span className="sr-only">{c.label}: 0</span></div>;
        return (
          <BoardPopover
            key={c.label}
            title={`${tone.title} · ${n}`}
            headClass={tone.head}
            trigger={
              <button
                type="button"
                aria-label={`${c.label}: ${n} — הצגת המרצים`}
                className={`${CELL} rounded-md transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${c.tone === "waiting" ? "text-board-ink" : tone.cls}`}
              >
                {body}
              </button>
            }
          >
            <LecturerRows o={o} kind={c.tone} lecturerOf={lecturerOf} onAssign={onAssign} onOpen={onOpen} />
          </BoardPopover>
        );
      })}
    </div>
  );
}

// תגית קטנה ליד מספר הפנייה, למה שאין לו עמודה. לחיצה פותחת אותה חלונית כמו במונים.
export function CounterTag({ tag, o, lecturerOf, onOpen }) {
  const tone = TONE[tag.tone];
  return (
    <span className="inline-flex" {...stopProps}>
      <BoardPopover
        title={`${tone.title} · ${tag.value}`}
        headClass={tone.head}
        trigger={
          <button type="button" aria-label={`${tag.label}: ${tag.value} — הצגת המרצים`} className={`inline-flex min-h-6 items-center gap-1 whitespace-nowrap rounded-full bg-signal-alt-soft px-2 text-[12px] font-semibold transition-[filter] hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${tone.cls}`}>
            {tag.tone === "alt" && <ArrowLeftRight className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />}
            {tag.label} <span className="tabular-nums">{tag.value}</span>
          </button>
        }
      >
        <LecturerRows o={o} kind={tag.tone} lecturerOf={lecturerOf} onOpen={onOpen} />
      </BoardPopover>
    </span>
  );
}

// רוחב שווה לכל מונה — כדי שיישבו באותו מקום בכל השורות.
const CELL = "board-counter flex min-w-0 flex-col items-center";
const MAX_FACES = 3;

function ApprovedFaces({ o, label, tone, lecturerOf, onAssign, onOpen }) {
  const preferred = new Set(o.preferred || []);
  const rows = ROWS.positive(o).sort((a, b) => Number(preferred.has(b.lecturerId)) - Number(preferred.has(a.lecturerId)));
  const more = rows.length - MAX_FACES;
  return (
    <div className={`${CELL} ${tone.cls}`}>
      <span className="sr-only">{rows.length}</span>
      <span className="relative flex items-center">
        {rows.slice(0, MAX_FACES).map((r, i) => (
          <span key={r.id} className={`flex rounded-full ring-2 ring-card ${i ? "-ms-2" : ""}`}>
            <ApprovedFace o={o} invite={r} lecturer={lecturerOf(r.lecturerId)} preferred={preferred.has(r.lecturerId)} onAssign={onAssign} onOpen={onOpen} size={24} />
          </span>
        ))}
        {more > 0 && <bdi dir="ltr" className="absolute right-full mr-0.5 text-[12px] font-semibold tabular-nums">+{more}</bdi>}
      </span>
      <span className="board-col-label text-[12px] leading-none">{label}</span>
    </div>
  );
}

// רשימת המרצים בחלונית של מונה. ★ = העדפת הלקוח. באישרו — שיבוץ (חלון האישור הקיים); בממתינים — וואטסאפ ותזכורת.
function LecturerRows({ o, kind, lecturerOf, onAssign, onOpen }) {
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
        note={kind === "sent" ? null : kind === "alt" ? <AltNote o={o} r={r} /> : kind === "waiting" ? <SentNote sentAt={r.sentAt} /> : null}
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
        {(kind === "alt" || kind === "interested") && (
          <button type="button" onClick={onOpen} className="inline-flex min-h-8 shrink-0 items-center rounded-lg border border-board-line bg-card px-2.5 text-[12.5px] font-semibold text-board-ink hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
            לפנייה ←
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

// המועד שהמרצה הציע. קביעת המועד נעשית בתוך הפנייה, אחרי בדיקה מול הלקוח.
const day = (d) => String(d).slice(0, 10).split("-").reverse().join("/");
function AltNote({ o, r }) {
  return (
    <span title={o.date ? `במקום ${day(o.date)}` : undefined}>
      מועד מוצע: <bdi dir="ltr" className="font-semibold tabular-nums text-board-ink">{day(r.altDate)}</bdi>{r.altTime && <> · <bdi dir="ltr" className="tabular-nums">{r.altTime}</bdi></>}
    </span>
  );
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
// ★ על פינת תמונת המרצה — העדפת הלקוח. ממוקם מעל התמונה, כך ששום דבר בשורה לא זז.
export function PrefBadge() {
  return (
    <span title="העדפת הלקוח" className="absolute -bottom-1 -start-1 grid h-[17px] w-[17px] place-items-center rounded-full bg-card text-board-pref">
      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
      <span className="sr-only">העדפת הלקוח</span>
    </span>
  );
}
