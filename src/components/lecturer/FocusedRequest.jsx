import { Lock, SearchX, CheckCircle2, XCircle } from "lucide-react";
import { AvailabilityRequestCard } from "@/components/lecturer/AvailabilityRequestCard";
import LectureOpenable from "@/components/lecturer/LectureOpenable";
import { ChevronLeft } from "lucide-react";
import { useLectureDetails } from "@/lib/lecture-details-context";

// הבקשה שהמרצה הגיע אליה מהקישור: פתוחה → כרטיס מענה; נענתה → התשובה; נסגרה / לא שייכת → הודעה ברורה.
export default function FocusedRequest({ request, onRespond, onShowCalendar }) {
  const openLecture = useLectureDetails();
  // גם כשהבקשה כבר נענתה או נסגרה — לחיצה על ההודעה פותחת את פרטי ההרצאה המלאים.
  const onDetails = openLecture && request?.opportunityId ? () => openLecture(request.opportunityId, request) : null;
  if (!request) {
    return <Box icon={SearchX} tone="muted" title="הבקשה לא נמצאה" text="הבקשה מהקישור אינה שייכת לחשבון שלך או שכבר אינה קיימת" />;
  }
  const closed = request.locked || request.outcome || request.status === "cancelled";
  if (closed) {
    return <Box icon={Lock} tone="muted" title="הבקשה נסגרה" text={`אי אפשר לענות עליה עוד${request.outcome ? ` — ${request.outcome}` : ""}`} onDetails={onDetails} />;
  }
  // מועד פתוח: התשובה היא עניין, לא זמינות — בלי הבטחה להמשך.
  if (request.status === "approved") {
    return request.openDate
      ? <Box icon={CheckCircle2} tone="ok" title="התשובה שלך נשמרה: יש לי עניין" text="תודה! אפשר לשנות את התשובה בכל עת עד לשיבוץ" onDetails={onDetails} />
      : <Box icon={CheckCircle2} tone="ok" title="התשובה שלך נשמרה: המועד מתאים לי" text="ניר יחזור אליך לגבי השיבוץ" onDetails={onDetails} />;
  }
  if (request.status === "declined") {
    return <Box icon={XCircle} tone="muted" title={request.openDate ? (request.altDate ? "התשובה שלך נשמרה: הצעת מועדים" : "התשובה שלך נשמרה: לא מתאים לי") : "התשובה שלך נשמרה: המועד לא מתאים לי"} text="תודה על העדכון" onDetails={onDetails} />;
  }
  return (
    <div>
      <p className="mb-3 text-[15px] font-semibold text-[#00808f]">הבקשה שהגעת אליה מהקישור</p>
      {!request.openDate && <p className="mb-3 text-[13.5px] text-muted-foreground">אישור זמינות אינו שיבוץ סופי. ניר יעדכן אותך אם נבחרת להרצאה.</p>}
      <AvailabilityRequestCard request={request} onRespond={onRespond} onShowCalendar={onShowCalendar} />
    </div>
  );
}

function Box({ icon: Icon, tone, title, text, onDetails }) {
  // onDetails — ההודעה כולה לחיצה (עם חץ), כמו שאר כרטיסי ההרצאה.
  const color = tone === "ok" ? "bg-[#e6f4ee] text-[#1a7f5a]" : "bg-muted text-muted-foreground";
  return (
    <LectureOpenable onOpen={onDetails} className="flex items-start gap-4 rounded-[14px] border border-[#d5e2e4] bg-white px-6 py-5">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-bold text-[#25383D]">{title}</p>
        <p className="mt-1 text-[15px] text-[#5d7378]">{text}</p>
      </div>
      {onDetails && <ChevronLeft className="mt-1 h-4 w-4 shrink-0 text-[#7b8f93]" aria-hidden />}
    </LectureOpenable>
  );
}