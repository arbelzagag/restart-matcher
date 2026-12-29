import { AlertTriangle, BellRing, CalendarClock, Check, Clock, Hand, Info } from "lucide-react";
import { SIGNAL } from "@/lib/signal-tones";
import SignalText from "@/components/SignalText";
import OpenDateBadge from "@/components/OpenDateBadge";

// חיוויים בתחתית הכרטיס — חיווי אחד ממוקד, וכמה רק כשבאמת נדרש. טקסט ואייקון לצד הצבע.
// compact — לצד כפתורים המעקב מוצג כפעמון בלבד, והנוסח המלא בריחוף ולקורא מסך.
// סיכון וחסימה תמיד מוצגים. זמן ההמתנה (ניטרלי) מוצג רק כשאין פעולה אחרת לבצע.
const ALERT = {
  risk: { tone: "risk", icon: AlertTriangle },
  action: { tone: "action", icon: Hand },
  wait: { tone: "wait", icon: Clock },
  ready: { tone: "ok", icon: Check },
};

export default function CardIndicators({ contactReview, alert, signals, followup, compact }) {
  const alt = signals.find((s) => s.key === "alt");
  const open = signals.find((s) => s.key === "open");
  const wait = !alert && signals.find((s) => s.key === "wait");
  if (!contactReview && !alert && !alt && !open && !wait && !followup) return null;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      {alert?.tone === "risk" && <SignalText tone="risk" icon={AlertTriangle}>{alert.text}</SignalText>}
      {contactReview && <SignalText tone="action" icon={Info}>לבדוק איש קשר</SignalText>}
      {alert && alert.tone !== "risk" && <SignalText tone={ALERT[alert.tone].tone} icon={ALERT[alert.tone].icon}>{alert.text}</SignalText>}
      {/* בקשות עם מועד פתוח — הצעד הבא הוא קביעת מועד מול הלקוח. */}
      {open && <OpenDateBadge>{open.text}</OpenDateBadge>}
      {alt && <SignalText tone="alt" icon={CalendarClock}>{alt.text}</SignalText>}
      {/* מעקב שנקבע בתיעוד הטיפול: רק השורה הזו משנה צבע (אפור/כחול/ענבר), לא הכרטיס. */}
      {followup && compact && <span title={followup.text} className={`inline-flex ${SIGNAL[followup.tone]}`}><BellRing className="h-3.5 w-3.5" strokeWidth={2.2} role="img" aria-label={followup.text} /></span>}
      {followup && !compact && <SignalText tone={followup.tone} icon={BellRing} title={followup.text}>{followup.text}</SignalText>}
      {wait && <SignalText tone="wait" icon={Clock} title={wait.title}>{wait.text}</SignalText>}
    </div>
  );
}