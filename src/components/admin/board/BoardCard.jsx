import { AlertTriangle } from "lucide-react";
import { cardLines, cardAlert } from "@/lib/board-cards";

const ALERT_TONE = {
  risk: "bg-amber-50 text-amber-800",
  action: "bg-accent text-accent-foreground",
  wait: "bg-muted text-muted-foreground",
};

// כרטיס פנייה לבן, קומפקטי ולחיץ. שם הלקוח בצבע קבוצת העל; חיווי בתחתית רק כשיש בו מידע נוסף.
export default function BoardCard({ o, history, nameOf, nameTone, onOpen }) {
  const alert = history ? null : cardAlert(o);
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex w-full flex-col self-start rounded-lg border bg-card px-3 py-2.5 text-start shadow-[0_1px_2px_rgba(18,54,59,.04)] transition-all hover:-translate-y-px hover:shadow-[0_6px_16px_rgba(18,54,59,.08)] ${
        alert?.tone === "risk" ? "border-amber-300" : "border-border hover:border-primary/30"
      }`}
    >
      <div className={`truncate text-[14px] font-bold leading-tight ${nameTone}`}>{o.org || o.contact || "פנייה"}</div>
      <dl className="mt-1.5 space-y-0.5 text-[12px] leading-snug">
        {cardLines(o, nameOf).map(([label, value]) => (
          <div key={label} className="flex gap-1.5">
            <dt className="shrink-0 text-muted-foreground">{label}</dt>
            <dd className="min-w-0 truncate font-semibold text-foreground" title={value}>{value}</dd>
          </div>
        ))}
      </dl>
      {alert && (
        <div className={`mt-2 flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px] font-semibold ${ALERT_TONE[alert.tone]}`}>
          {alert.tone === "risk" && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
          <span className="truncate">{alert.text}</span>
        </div>
      )}
    </button>
  );
}