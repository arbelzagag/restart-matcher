import { Lock, SearchX, CheckCircle2, XCircle } from "lucide-react";
import { AvailabilityRequestCard } from "@/components/lecturer/AvailabilityRequestCard";

// הבקשה שהמרצה הגיע אליה מהקישור: פתוחה → כרטיס מענה; נענתה → התשובה; נסגרה / לא שייכת → הודעה ברורה.
export default function FocusedRequest({ request, onRespond, onShowCalendar }) {
  if (!request) {
    return <Box icon={SearchX} tone="muted" title="הבקשה לא נמצאה" text="הבקשה מהקישור אינה שייכת לחשבון שלך או שכבר אינה קיימת" />;
  }
  const closed = request.locked || request.outcome || request.status === "cancelled";
  if (closed) {
    return <Box icon={Lock} tone="muted" title="הבקשה נסגרה" text={`אי אפשר לענות עליה עוד${request.outcome ? ` — ${request.outcome}` : ""}`} />;
  }
  // מועד פתוח: התשובה היא עניין, לא זמינות — בלי הבטחה להמשך.
  if (request.status === "approved") {
    return request.openDate
      ? <Box icon={CheckCircle2} tone="ok" title="התשובה שלך נשמרה: יש לי עניין" text="תודה! אפשר לשנות את התשובה בכל עת עד לשיבוץ" />
      : <Box icon={CheckCircle2} tone="ok" title="התשובה שלך נשמרה: המועד מתאים לי" text="ניר יחזור אליך לגבי השיבוץ" />;
  }
  if (request.status === "declined") {
    return <Box icon={XCircle} tone="muted" title={request.openDate ? (request.altDate ? "התשובה שלך נשמרה: הצעת מועדים" : "התשובה שלך נשמרה: לא מתאים לי") : "התשובה שלך נשמרה: המועד לא מתאים לי"} text="תודה על העדכון" />;
  }
  return (
    <div>
      <p className="mb-3 text-[15px] font-semibold text-[#00808f]">הבקשה שהגעת אליה מהקישור</p>
      <AvailabilityRequestCard request={request} primary onRespond={onRespond} onShowCalendar={onShowCalendar} />
    </div>
  );
}

function Box({ icon: Icon, tone, title, text }) {
  const color = tone === "ok" ? "bg-[#e6f4ee] text-[#1a7f5a]" : "bg-muted text-muted-foreground";
  return (
    <div className="flex items-start gap-4 rounded-[14px] border border-[#d5e2e4] bg-white px-6 py-5">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-[17px] font-bold text-[#25383D]">{title}</p>
        <p className="mt-1 text-[15px] text-[#5d7378]">{text}</p>
      </div>
    </div>
  );
}