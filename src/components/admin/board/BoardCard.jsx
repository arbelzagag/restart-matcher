import { AlertTriangle } from "lucide-react";
import { cardLines, cardAlert } from "@/lib/board-cards";

const ALERT_TONE = {
  risk: "bg-amber-50 text-amber-800",
  action: "bg-accent text-accent-foreground",
  wait: "bg-muted text-board-muted",
};
// ערכי תאריך ושעה מוצגים בכיווניות מספרית (משמאל לימין).
const LTR_LABELS = new Set(["מועד", "מועד מבוקש", "התקבלה"]);

// כרטיס פנייה לבן ברוחב מלא — שם הלקוח בצבע קבוצת העל, פרטים זה לצד זה, וחיווי בתחתית רק כשיש בו מידע נוסף.
export default function BoardCard({ o, history, nameOf, nameTone, onOpen }) {
  const alert = history ? null : cardAlert(o);
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`w-full shrink-0 rounded-lg border bg-card px-3.5 py-2.5 text-start transition-colors hover:bg-board-page ${
        alert?.tone === "risk" ? "border-amber-300" : "border-board-line"
      }`}
    >
      <div className={`truncate text-[15px] font-bold leading-tight ${nameTone}`}>{o.org || o.contact || "פנייה"}</div>
      <dl className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-[13px] leading-snug">
        {cardLines(o, nameOf).map(([label, value]) => (
          <div key={label} className="flex min-w-0 max-w-full gap-1.5">
            <dt className="shrink-0 text-board-muted">{label}</dt>
            <dd className="min-w-0 truncate font-semibold text-board-ink" dir={LTR_LABELS.has(label) ? "ltr" : undefined} title={value}>{value}</dd>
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