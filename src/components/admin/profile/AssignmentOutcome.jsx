import { CheckCircle2, AlertCircle, Bell } from "lucide-react";
import LecturerWhatsAppCard from "./LecturerWhatsAppCard";
import LecturerInviteEmail from "./LecturerInviteEmail";
import ClientConfirmationEmail from "./ClientConfirmationEmail";

// תוצאת השיבוץ לפי ערוץ — הודעה במערכת, WhatsApp ומייל זימון למרצה, ואישור שיבוץ ללקוח (נשלח בלחיצה).
export function AssignmentOutcome({ channels, opportunityId, direct = false }) {
  const { inApp, clientEmail, lecturer, values, whatsappTemplate } = channels;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-[15px] font-bold text-green-700">
        <CheckCircle2 className="h-5 w-5" /> השיבוץ נשמר, שאר בקשות הזמינות נסגרו
      </div>

      <Row icon={Bell} title="הודעה למרצה בתוך המערכת"
        tag={inApp.status === "sent" ? "נשלחה" : "לא נשמרה"}
        tone={inApp.status === "sent" ? "ok" : "warn"}
        detail={inApp.status === "sent" ? "המרצה יראה ״מחכה לך הרצאה חדשה״ בכניסה הבאה" : "השיבוץ נשמר, אך ההודעה למרצה לא נשמרה"} />

      <LecturerWhatsAppCard lecturer={lecturer} values={values} template={whatsappTemplate} direct={direct} />
      <LecturerInviteEmail opportunityId={opportunityId} lecturer={lecturer} values={values} />

      <ClientConfirmationEmail opportunityId={opportunityId} email={clientEmail} />
    </div>
  );
}

const TONES = {
  ok: "bg-green-100 text-green-700",
  warn: "bg-amber-100 text-amber-800",
  muted: "bg-muted text-muted-foreground",
};

function Row({ icon: Icon, title, tag, tone, detail }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="flex items-center gap-2 text-[14px] font-bold text-foreground">
        <Icon className="h-4 w-4 text-primary" /> {title}
        <span className={`mr-auto rounded-full px-2 py-0.5 text-[12px] font-bold ${TONES[tone]}`}>
          {tone === "warn" && <AlertCircle className="ml-1 inline h-3 w-3" />}{tag}
        </span>
      </div>
      <div className="mt-1 pr-6 text-[13px] text-muted-foreground">{detail}</div>
    </div>
  );
}