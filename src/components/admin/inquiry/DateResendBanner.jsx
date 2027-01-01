import { CalendarClock, Loader2 } from "lucide-react";
import { resendTargets } from "@/lib/date-resend";
import { isOpenDate } from "@/lib/response-groups";

const fmt = (d) => (d ? String(d).split("-").reverse().join("/") : "");

// אחרי שנקבע מועד (מבקשה עם מועד פתוח) או שהמועד השתנה: הצעה לשלוח את המועד הנוכחי לאישור
// למרצים שענו על בקשה בלי מועד או על מועד קודם. רק ניר שולח — לא אוטומטית.
// dirty — המועד בטופס שונה מהשמור: קודם שומרים, ואז שולחים את המועד השמור.
export default function DateResendBanner({ live = [], date, time, dirty, busy, onResend }) {
  const targets = resendTargets(live, date, time);
  if (!targets.length) return null;
  const allOpen = targets.every(isOpenDate);
  const n = targets.length;
  const who = n === 1 ? "מרצה אחד" : `${n} מרצים`;
  const text = allOpen
    ? `${who} ${n === 1 ? "קיבל" : "קיבלו"} בקשה עם מועד פתוח. נקבע מועד: ${fmt(date)} · ${time}`
    : `המועד השתנה ל־${fmt(date)} · ${time}. ${who} ${n === 1 ? "קיבל" : "קיבלו"} בקשה ${targets.some(isOpenDate) ? "למועד קודם או בלי מועד" : "למועד קודם"}`;

  return (
    <div id="date-resend" className="flex scroll-mt-6 flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-dashed border-[#9d92e6] bg-[#f6f5fe] px-3.5 py-2.5">
      <p className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px] font-semibold text-[#3d3394]">
        <CalendarClock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>{text}</span>
      </p>
      {dirty ? (
        <span className="text-[12px] text-muted-foreground">יש לשמור את המועד לפני השליחה</span>
      ) : (
        <button type="button" disabled={!!busy} onClick={onResend} className="btn-secondary h-8 px-3 text-[13px]">
          {busy === "resend_date" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          שליחת המועד לאישור ({n})
        </button>
      )}
    </div>
  );
}
