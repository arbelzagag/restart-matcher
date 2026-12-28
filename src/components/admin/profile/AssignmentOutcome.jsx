import LecturerWhatsAppCard from "./LecturerWhatsAppCard";
import LecturerInviteEmail from "./LecturerInviteEmail";
import ChannelRow from "./ChannelRow";

// תוצאת השיבוץ בשורות קצרות: הודעה במערכת, זימון ליומן ווואטסאפ למרצה, ועדכון ללקוח (הדגמה).
// הנוסח נפתח רק בלחיצה.
export function AssignmentOutcome({ channels, opportunityId, direct = false }) {
  const { inApp, clientEmail, lecturer, values } = channels;
  const summary = [lecturer.name || "המרצה", values?.["תאריך"], values?.["שעה"]].filter(Boolean).join(" · ");
  const sent = inApp.status === "sent";
  return (
    <div>
      <div className="pb-3 text-[14px] leading-relaxed">
        <p className="font-bold text-foreground">{summary}</p>
        <p className="text-muted-foreground">שאר הבקשות נסגרו.</p>
      </div>
      <ChannelRow
        title="הודעה במערכת"
        detail={sent ? "למרצה, תופיע בכניסה הבאה" : "השיבוץ נשמר, אך ההודעה לא נשמרה"}
        status={<span className={`text-[13px] font-bold ${sent ? "text-signal-ok" : "text-[#8a5a12]"}`}>{sent ? "✓ נשלחה" : "לא נשמרה"}</span>}
      />
      <LecturerInviteEmail opportunityId={opportunityId} lecturer={lecturer} values={values} />
      <LecturerWhatsAppCard lecturer={lecturer} values={values} direct={direct} />
      <ChannelRow
        title="עדכון ללקוח"
        detail="הדגמה בלבד, לא נשלח. מעדכנים בטלפון"
        preview={<>
          <div className="text-muted-foreground">אל: {clientEmail.to || "אין כתובת דוא״ל ללקוח"}</div>
          <div className="font-medium">{clientEmail.subject}</div>
          <p className="mt-1 whitespace-pre-line">{clientEmail.body}</p>
        </>}
      />
    </div>
  );
}
