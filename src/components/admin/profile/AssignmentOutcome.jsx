import { CheckCircle2 } from "lucide-react";
import LecturerWhatsAppCard from "./LecturerWhatsAppCard";
import LecturerInviteEmail from "./LecturerInviteEmail";
import ChannelRow from "./ChannelRow";

// תוצאת השיבוץ: רשימת שורות קצרה — הודעה במערכת למרצה, וואטסאפ, זימון ביומן, ועדכון ללקוח (הדגמה).
// בכל שורה: תצוגה / עריכה / שליחה, והתוכן נפתח רק בלחיצה.
export function AssignmentOutcome({ channels, opportunityId, direct = false }) {
  const { inApp, clientEmail, lecturer, values } = channels;
  const sent = inApp.status === "sent";
  return (
    <div>
      <div className="flex items-center gap-2 pb-3 text-[15px] font-semibold text-green-700">
        <CheckCircle2 className="h-5 w-5" /> השיבוץ נשמר, שאר בקשות הזמינות נסגרו
      </div>
      <ChannelRow
        title="המרצה: הודעה במערכת"
        detail={sent ? "תופיע לו בכניסה הבאה" : "השיבוץ נשמר, אך ההודעה לא נשמרה"}
        status={<span className={`text-[12px] font-medium ${sent ? "text-green-700" : "text-amber-700"}`}>{sent ? "נשלחה" : "לא נשמרה"}</span>}
      />
      <LecturerWhatsAppCard lecturer={lecturer} values={values} direct={direct} />
      <LecturerInviteEmail opportunityId={opportunityId} lecturer={lecturer} values={values} />
      <ChannelRow
        title="הלקוח: הודעת אישור"
        detail="הדגמה · לא נשלח בפועל"
        preview={<>
          <div className="text-muted-foreground">אל: {clientEmail.to || "אין כתובת דוא״ל ללקוח"}</div>
          <div className="font-medium">{clientEmail.subject}</div>
          <p className="mt-1 whitespace-pre-line">{clientEmail.body}</p>
        </>}
      />
    </div>
  );
}
