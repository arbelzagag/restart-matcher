import { CheckCircle2, AlertCircle, Mail, Bell, FlaskConical } from "lucide-react";
import LecturerWhatsAppCard from "./LecturerWhatsAppCard";
import LecturerInviteEmail from "./LecturerInviteEmail";

// תוצאת השיבוץ לפי ערוץ — הודעה במערכת, WhatsApp ומייל זימון למרצה, ועדכון ללקוח (הדגמה).
export function AssignmentOutcome({ channels, opportunityId, direct = false }) {
  const { inApp, clientEmail, lecturer, values } = channels;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-[15px] font-bold text-green-700">
        <CheckCircle2 className="h-5 w-5" /> השיבוץ נשמר, שאר בקשות הזמינות נסגרו
      </div>

      <Row icon={Bell} title="הודעה למרצה בתוך המערכת"
        tag={inApp.status === "sent" ? "נשלחה" : "לא נשמרה"}
        tone={inApp.status === "sent" ? "ok" : "warn"}
        detail={inApp.status === "sent" ? "המרצה יראה ״מחכה לך הרצאה חדשה״ בכניסה הבאה" : "השיבוץ נשמר, אך ההודעה למרצה לא נשמרה"} />

      <LecturerWhatsAppCard lecturer={lecturer} values={values} direct={direct} />
      <LecturerInviteEmail opportunityId={opportunityId} lecturer={lecturer} values={values} />

      <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/60 p-3">
        <div className="flex items-center gap-2 text-[14px] font-bold text-foreground">
          <Mail className="h-4 w-4 text-primary" /> דוא״ל אוטומטי ללקוח
          <span className="mr-auto inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[12px] font-bold text-amber-800">
            <FlaskConical className="h-3 w-3" /> הדגמה · לא נשלח בפועל
          </span>
        </div>
        <div className="mt-2 rounded-lg border border-border bg-card p-3 text-[13px]">
          <div className="text-muted-foreground">אל: <span className="font-medium text-foreground">{clientEmail.to || "אין כתובת דוא״ל ללקוח"}</span></div>
          <div className="text-muted-foreground">נושא: <span className="font-medium text-foreground">{clientEmail.subject}</span></div>
          <p className="mt-2 whitespace-pre-line leading-relaxed text-foreground">{clientEmail.body}</p>
        </div>
      </div>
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