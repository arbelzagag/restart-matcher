import { CalendarClock, Check, Hourglass, Send, Star, X } from "lucide-react";
import { SIGNAL } from "@/lib/signal-tones";
import BoardPopover, { PopoverRow, stopProps } from "./BoardPopover";
import { ReminderBell, WhatsAppIcon, waDetailsOf } from "./LecturerQuick";

// מוני תשובות הזמינות — שפה סמנטית אחת: נשלחו טורקיז, אישרו ירוק, סירבו אדום מעודן,
// ממתינים ענבר עדין, מועד חלופי כחול (כשהמונה קיים). אפס — אפור ניטרלי.
// הצבע חל על המספר, התווית והאייקון בלבד; רקע הסרגל נשאר אחיד.
// מונה שאינו אפס נפתח בלחיצה לחלונית בצבע שלו, עם שמות המרצים — בלי להיכנס לפנייה.
const TONE = {
  sent: { cls: SIGNAL.sent, icon: Send, head: "bg-signal-sent/10 text-signal-sent", title: "נשלחה בקשה" },
  positive: { cls: SIGNAL.ok, icon: Check, head: "bg-signal-ok-soft text-signal-ok", title: "אישרו זמינות" },
  negative: { cls: SIGNAL.declined, icon: X, head: "bg-signal-declined/10 text-signal-declined", title: "סירבו" },
  waiting: { cls: SIGNAL.pending, icon: Hourglass, head: "bg-signal-pending/10 text-signal-pending", title: "ממתינים לתשובה" },
  alt: { cls: SIGNAL.alt, icon: CalendarClock, head: "bg-signal-alt-soft text-signal-alt", title: "הציעו מועד חלופי" },
};

const STATUS_NOTE = { approved: "אישר/ה", declined: "סירב/ה", pending: "ממתין/ה" };
const live = (o) => (o.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled");
// אותה חלוקה כמו מוני הכרטיס: ״מעוניין/ת״ במועד פתוח נספר בנשלחו בלבד.
const ROWS = {
  sent: (o) => live(o),
  positive: (o) => live(o).filter((r) => r.status === "approved" && !r.openDate),
  negative: (o) => live(o).filter((r) => r.status === "declined"),
  waiting: (o) => live(o).filter((r) => r.status === "pending"),
};

export default function CardCounters({ counters, o, lecturerOf }) {
  return (
    <div className="mt-2 grid auto-cols-fr grid-flow-col gap-1 rounded-md bg-secondary/50 px-1 py-1" {...stopProps}>
      {counters.map((c) => {
        const tone = TONE[c.tone] || TONE.sent;
        const Icon = tone.icon;
        const n = Number(c.value);
        const body = (
          <>
            <span className="text-[17px] font-bold leading-none tabular-nums">{c.value}</span>
            <span className="inline-flex min-w-0 items-center gap-1 text-[11.5px] font-medium leading-none">
              <Icon className="h-3 w-3 shrink-0" strokeWidth={2.4} aria-hidden="true" />
              <span className="truncate">{c.label}</span>
            </span>
          </>
        );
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
            <LecturerRows o={o} kind={c.tone} lecturerOf={lecturerOf} />
          </BoardPopover>
        );
      })}
    </div>
  );
}

// רשימת המרצים בחלונית של מונה. ★ = העדפת הלקוח. בממתינים — וואטסאפ ותזכורת לכל מרצה.
function LecturerRows({ o, kind, lecturerOf }) {
  const preferred = new Set(o.preferred || []);
  const rows = ROWS[kind](o).sort((a, b) => Number(preferred.has(b.lecturerId)) - Number(preferred.has(a.lecturerId)));
  return rows.map((r) => {
    const lecturer = lecturerOf(r.lecturerId) || { name: "מרצה" };
    return (
      <PopoverRow
        key={r.id}
        name={
          <span className="inline-flex items-center gap-1">
            {lecturer.name}
            {preferred.has(r.lecturerId) && <PrefStar />}
          </span>
        }
        note={kind === "sent" ? STATUS_NOTE[r.status] : r.altDate ? "הציע/ה מועד חלופי" : null}
      >
        {kind === "waiting" && (
          <span className="flex items-center">
            <WhatsAppIcon lecturer={lecturer} details={waDetailsOf(o)} />
            <ReminderBell lecturer={lecturer} />
          </span>
        )}
      </PopoverRow>
    );
  });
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
