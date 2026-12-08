import { AlertTriangle, Check } from "lucide-react";
import { cardLines, cardAlert, isUrgentCard, matchSignals } from "@/lib/board-cards";
import CardHeader from "./CardHeader";
import CardCounters from "./CardCounters";
import CardSignals from "./CardSignals";

const NONE = "טרם נקבע";
// חיווי תפעולי: טקסט וצבע בלבד — בלי רקעים מלאים.
const ALERT_TONE = {
  risk: "text-red-700",
  action: "text-amber-800",
  wait: "text-board-muted",
  ready: "text-emerald-700",
};

const metaTone = (m) =>
  m.tone === "positive" && Number(m.value) > 0 ? "text-emerald-700" : m.value === NONE ? "text-board-muted" : "text-board-ink";

// כרטיס פנייה לבן: ראש עם שם הלקוח, מועד ההרצאה במיקום קבוע ובולט, ומידע משני מתחתיו.
export default function BoardCard({ o, history, nameOf, nameTone, onOpen }) {
  const alert = history ? null : cardAlert(o);
  const signals = history ? [] : matchSignals(o);
  // דחיפות מוצגת כחיווי קטן; כשיש התראת סיכון היא כבר מכסה את המצב.
  const urgent = !history && isUrgentCard(o) && alert?.tone !== "risk";
  const lines = cardLines(o, nameOf);
  const received = lines.find((l) => l.kind === "received");
  const topic = lines.find((l) => l.kind === "topic");
  const date = lines.find((l) => l.kind === "date");
  const counters = lines.filter((l) => l.kind === "counter");
  const meta = lines.filter((l) => l.kind === "meta");
  const missing = lines.find((l) => l.kind === "missing");
  // "פנייה חדשה": מימין שם הארגון, מתחתיו שם הלקוח ואז הנושא; משמאל תאריך הקבלה והמועד המבוקש בעמודה אחת.
  const isNew = o.status === "חדשה";

  const topicLine = topic && (
    <div className="mt-1.5 flex min-w-0 gap-1.5 text-[13px] leading-snug">
      <span className="shrink-0 text-board-muted">{topic.label}</span>
      <span
        className={`min-w-0 truncate font-medium ${topic.value === NONE ? "text-board-muted" : "text-board-ink"}`}
        title={topic.value}
      >
        {topic.value}
      </span>
    </div>
  );

  const dateLine = date && (
    <div className="mt-1 flex min-w-0 items-baseline gap-1.5 text-[14px] leading-tight">
      <span className="shrink-0 text-[12px] text-board-muted">{date.label}</span>
      <span
        className={`min-w-0 truncate font-semibold tabular-nums ${date.value === NONE ? "text-destructive/70" : "text-board-ink"}`}
        dir={date.value === NONE ? undefined : "ltr"}
        title={date.value}
      >
        {date.value}
      </span>
    </div>
  );

  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full shrink-0 rounded-lg border border-board-line bg-card px-3.5 py-2.5 text-start transition-all hover:border-board-muted/40 hover:bg-board-page hover:shadow-[0_2px_8px_rgba(18,54,59,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-1"
    >
      {isNew ? (
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <CardHeader title={o.org || o.contact || "פנייה"} nameTone={nameTone} urgent={urgent} />
            {o.org && o.contact && (
              <div className="mt-0.5 flex min-w-0 gap-1.5 text-[13px] leading-snug" title={o.contact}>
                <span className="shrink-0 text-board-muted">לקוח</span>
                <span className="min-w-0 truncate font-medium text-board-ink">{o.contact}</span>
              </div>
            )}
            {topicLine}
          </div>
          <div className="shrink-0 space-y-0.5 text-end">
            {received && (
              <div className="text-[12px] font-medium leading-snug text-board-muted">
                {received.label} <span dir="ltr" className="tabular-nums">{received.value}</span>
              </div>
            )}
            {date && (
              <div className="flex min-w-0 items-baseline justify-end gap-1 text-[12px] leading-snug">
                <span className="shrink-0 font-medium text-board-muted">{date.label}</span>
                <span
                  className={`min-w-0 truncate font-bold tabular-nums ${date.value === NONE ? "text-destructive/70" : "text-board-ink"}`}
                  dir={date.value === NONE ? undefined : "ltr"}
                  title={date.value}
                >
                  {date.value}
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <CardHeader title={o.org || o.contact || "פנייה"} nameTone={nameTone} urgent={urgent} received={received} />
          {topicLine}
          {dateLine}
        </>
      )}

      {counters.length > 0 && <CardCounters counters={counters} />}

      {o.contactReview && (
        <div className="mt-1.5 flex min-w-0 items-center gap-1 text-[12.5px] font-medium leading-snug text-amber-800">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span className="truncate">לבדוק איש קשר</span>
        </div>
      )}

      {meta.length > 0 && (
        <dl className="mt-1.5 space-y-0.5">
          {meta.map((m) => (
            <div key={m.label} className="flex min-w-0 gap-1.5 text-[13px] leading-snug">
              <dt className="shrink-0 text-board-muted">{m.label}</dt>
              <dd className={`min-w-0 truncate font-medium ${metaTone(m)}`} title={m.value}>
                {m.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {missing && (
        <div className="mt-1.5 flex min-w-0 items-start gap-1 text-[12.5px] leading-snug text-amber-800">
          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
          <span className="min-w-0 truncate" title={missing.value}>
            <span className="font-semibold">{missing.label}: </span>
            {missing.value}
          </span>
        </div>
      )}

      <CardSignals signals={signals} />

      {alert && (
        <div className={`mt-1.5 flex min-w-0 items-center gap-1 text-[12px] font-medium leading-snug ${ALERT_TONE[alert.tone]}`}>
          {alert.tone === "risk" && <AlertTriangle className="h-3 w-3 shrink-0" />}
          {alert.tone === "ready" && <Check className="h-3 w-3 shrink-0" strokeWidth={2.6} />}
          <span className="truncate">{alert.text}</span>
        </div>
      )}
    </button>
  );
}