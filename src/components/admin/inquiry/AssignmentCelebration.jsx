import { AlertCircle, CalendarCheck, CheckCheck, Clock, MailCheck, MapPin, Video } from "lucide-react";
import MatchBanner from "./MatchBanner";
import CelebrationLecturer from "./CelebrationLecturer";

const fmt = (d) => (d ? d.split("-").reverse().join("/") : "");

// רגע השיבוץ: מוצג באזור ההרצאה המתוכננת מיד אחרי שיבוץ מוצלח, עד היציאה מהפנייה.
// outcome — תוצאת השיבוץ מהשרת (האם ההודעה למרצה נשמרה).
export default function AssignmentCelebration({ opportunity: o, form, lecturer, outcome, onReplace }) {
  const virtual = form.format === "virtual";
  const details = [
    { icon: CalendarCheck, label: "מועד ההרצאה", value: fmt(form.date) },
    { icon: Clock, label: "שעה", value: form.time },
    { icon: virtual ? Video : MapPin, label: "מיקום", value: virtual ? "הרצאה מקוונת" : form.location },
  ];
  const notified = outcome?.inApp?.status === "sent";
  return (
    <section id="assign" className="scroll-mt-6 rounded-2xl border border-board-ops/25 bg-card p-5">
      <MatchBanner />
      <CelebrationLecturer lecturerId={o.lecturer} lecturer={lecturer} onReplace={onReplace} />
      <ul className="grid grid-cols-3 border-y border-border py-6">
        {details.map(({ icon: Icon, label, value }) => (
          <li key={label} className="flex flex-col items-center gap-1.5 text-center">
            <Icon className="h-[18px] w-[18px] text-board-ops" aria-hidden="true" />
            <span className="text-[15px] text-muted-foreground">{label}</span>
            <span className={`text-[19px] font-bold tabular-nums ${value ? "text-foreground" : "text-muted-foreground"}`}>{value || "טרם נקבע"}</span>
          </li>
        ))}
      </ul>
      <ul className="space-y-1 pt-4 text-[14px]">
        <li className={`flex items-center gap-2 py-2 ${notified ? "text-board-ops" : "text-signal-urgent"}`}>
          {notified ? <MailCheck className="h-4 w-4" aria-hidden="true" /> : <AlertCircle className="h-4 w-4" aria-hidden="true" />}
          {notified ? "אישור השיבוץ נשלח למרצה" : "השיבוץ נשמר, אך ההודעה למרצה לא נשמרה"}
        </li>
        <li className="flex items-center gap-2 py-2 text-muted-foreground">
          <CheckCheck className="h-4 w-4" aria-hidden="true" /> יתר בקשות הזמינות נסגרו
        </li>
      </ul>
    </section>
  );
}