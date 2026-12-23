import { AlertTriangle, BellRing, CalendarClock, Check, Clock, Hand, Info } from "lucide-react";
import SignalText from "@/components/SignalText";
import OpenDateBadge from "@/components/OpenDateBadge";
import QuickComplete from "./QuickComplete";

// חיוויים בתחתית הכרטיס — חיווי אחד ממוקד, וכמה רק כשבאמת נדרש. טקסט ואייקון לצד הצבע.
// סיכון וחסימה תמיד מוצגים. זמן ההמתנה (ניטרלי) מוצג רק כשאין פעולה אחרת לבצע.
const ALERT = {
  risk: { tone: "risk", icon: AlertTriangle },
  action: { tone: "action", icon: Hand },
  wait: { tone: "wait", icon: Clock },
  ready: { tone: "ok", icon: Check },
};

export default function CardIndicators({ o, onOpen, contactReview, missing, alert, signals, followup }) {
  const alt = signals.find((s) => s.key === "alt");
  const open = signals.find((s) => s.key === "open");
  const wait = !alert && signals.find((s) => s.key === "wait");
  if (!contactReview && !missing && !alert && !alt && !open && !wait && !followup) return null;
  return (
    <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      {alert?.tone === "risk" && <SignalText tone="risk" icon={AlertTriangle}>{alert.text}</SignalText>}
      {contactReview && <SignalText tone="action" icon={Info}>לבדוק איש קשר</SignalText>}
      {/* פרטים שחוסמים את הצעד הבא (שליחת בקשות זמינות) — לחיצה פותחת השלמה מהירה. */}
      {missing && <QuickComplete o={o} missing={missing} onOpen={onOpen} />}
      {alert && alert.tone !== "risk" && <SignalText tone={ALERT[alert.tone].tone} icon={ALERT[alert.tone].icon}>{alert.text}</SignalText>}
      {/* בקשות עם מועד פתוח — הצעד הבא הוא קביעת מועד מול הלקוח. */}
      {open && <OpenDateBadge>{open.text}</OpenDateBadge>}
      {alt && <SignalText tone="alt" icon={CalendarClock}>{alt.text}</SignalText>}
      {/* מעקב שנקבע בתיעוד הטיפול: רק השורה הזו משנה צבע (אפור/כחול/ענבר), לא הכרטיס. */}
      {followup && <SignalText tone={followup.tone} icon={BellRing} title={followup.text}>{followup.text}</SignalText>}
      {wait && <SignalText tone="wait" icon={Clock} title={wait.title}>{wait.text}</SignalText>}
    </div>
  );
}