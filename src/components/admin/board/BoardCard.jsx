import { AlertTriangle, Clock } from "lucide-react";
import { cardLines, cardAlert, isUrgentCard } from "@/lib/board-cards";

const ALERT_TONE = {
  risk: "bg-amber-50 text-amber-800",
  action: "bg-accent text-accent-foreground",
  wait: "bg-muted text-board-muted",
};
// ערכי תאריך ושעה מוצגים בכיווניות מספרית (משמאל לימין).
const LTR_LABELS = new Set(["מועד", "מועד מבוקש", "התקבלה"]);

// כרטיס פנייה לבן ברוחב מלא — שם הלקוח בצבע קבוצת העל, פרטים זה לצד זה, וחיווי עדין בלבד.
export default function BoardCard({ o, history, nameOf, nameTone, onOpen }) {
  const alert = history ? null : cardAlert(o);
  // דחיפות מוצגת כחיווי קטן; כשיש התראת סיכון היא כבר מכסה את המצב.
  const urgent = !history && isUrgentCard(o) && alert?.tone !== "risk";
  // תאריך הקבלה מוצג בראש הכרטיס (צד שמאל) ולא בשורת הפרטים.
  const allLines = cardLines(o, nameOf);
  const received = allLines.find(([label]) => label === "התקבלה");
  const lines = received ? allLines.filter(([label]) => label !== "התקבלה") : allLines;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full shrink-0 rounded-lg border border-board-line bg-card px-3.5 py-2.5 text-start transition-all hover:border-board-muted/40 hover:bg-board-page hover:shadow-[0_2px_8px_rgba(18,54,59,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-1"
    >
      <div className="flex items-center gap-1.5">
        <span className={`min-w-0 truncate text-[15px] font-semibold leading-tight ${nameTone}`}>{o.org || o.contact || "פנייה"}</span>
        {urgent && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[11.5px] font-semibold text-board-muted">
            <Clock className="h-3 w-3" />
            דחוף
          </span>
        )}
        {received && (
          <span className="ms-auto shrink-0 text-[12px] font-medium text-board-muted" title={`התקבלה ${received[1]}`}>
            <span dir="ltr">{received[1]}</span>
          </span>
        )}
      </div>
      <dl className={`mt-1.5 gap-x-5 gap-y-1 text-[13px] leading-snug ${lines.length <= 3 ? "grid grid-cols-[minmax(0,1fr)_auto_auto]" : "flex flex-wrap"}`}>
        {lines.map(([label, value]) => (
          <div key={label} className="flex min-w-0 max-w-full gap-1.5">
            <dt className="shrink-0 text-board-muted">{label}</dt>
            <dd
              className={`min-w-0 truncate font-semibold ${value === "טרם נקבע" ? "text-destructive/70" : "text-board-ink"}`}
              dir={LTR_LABELS.has(label) ? "ltr" : undefined}
              title={value}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {alert && (
        <div className={`mt-2 flex items-center gap-1.5 rounded-md px-2 py-1 text-[12.5px] font-semibold ${ALERT_TONE[alert.tone]}`}>
          {alert.tone === "risk" && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
          <span className="truncate">{alert.text}</span>
        </div>
      )}
    </button>
  );
}