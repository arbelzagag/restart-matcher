import { Check } from "lucide-react";
import { cardLines, cardAlert, isUrgentCard, matchSignals, urgencyText } from "@/lib/board-cards";
import CardCounters from "./CardCounters";
import CardDate from "./CardDate";
import CardIndicators from "./CardIndicators";

const NONE = "טרם נקבע";
const metaTone = (m) =>
  m.value === NONE ? "text-board-muted"
    : m.tone === "positive" ? (Number(m.value) > 0 ? "text-signal-ok" : "text-board-muted")
    : m.tone === "pref" ? "text-board-pref" : "text-board-ink";

// כרטיס פנייה: מימין שם הלקוח, הנושא ופרטי המרצה והמיקום כשרלוונטיים; משמאל המועד — תאריך ומתחתיו השעה;
// בתחתית מוני הזמינות (בבדיקת זמינות) וחיווי תפעולי ממוקד. urgentSection — הכרטיס בקבוצת ״דחופות״.
export default function BoardCard({ o, history, nameOf, nameTone, onOpen, urgentSection = false }) {
  const alert = history ? null : cardAlert(o);
  const signals = history ? [] : matchSignals(o);
  // דחיפות מוצגת ליד המועד; כשיש התראת סיכון היא כבר מכסה את המצב.
  const urgent = !history && isUrgentCard(o) && alert?.tone !== "risk" ? urgencyText(o) : null;
  const lines = cardLines(o, nameOf);
  const pick = (kind) => lines.find((l) => l.kind === kind);
  const topic = pick("topic");
  const counters = lines.filter((l) => l.kind === "counter");
  const meta = lines.filter((l) => l.kind === "meta");

  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full shrink-0 rounded-lg border border-board-line bg-card px-3.5 py-2.5 text-start transition-all hover:border-board-muted/40 hover:bg-board-page hover:shadow-[0_2px_8px_rgba(18,54,59,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-1"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className={`truncate text-[15px] font-semibold leading-tight ${nameTone}`}>{o.org || o.contact || "פנייה"}</div>
          {o.status === "חדשה" && o.org && o.contact && (
            <Line label="לקוח" value={o.contact} className="mt-0.5" />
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
              <Line key={m.label} label={m.label} value={m.value} valueClass={metaTone(m)} className="mt-0.5" />
            )
          ))}
        </div>
        <CardDate date={pick("date")} received={pick("received")} urgent={urgent} quiet={urgentSection} />
      </div>

      {counters.length > 0 && <CardCounters counters={counters} />}

      <CardIndicators contactReview={o.contactReview} missing={pick("missing")} alert={alert} signals={signals} />
    </button>
  );
}

function Line({ label, value, valueClass, className = "" }) {
  return (
    <div className={`flex min-w-0 gap-1.5 text-[13px] leading-snug ${className}`}>
      <span className="shrink-0 text-board-muted">{label}</span>
      <span className={`min-w-0 truncate font-medium ${valueClass || (value === NONE ? "text-board-muted" : "text-board-ink")}`} title={value}>
        {value}
      </span>
    </div>
  );
}