import { useState } from "react";
import { Loader2, CheckCircle2, CalendarClock } from "lucide-react";
import { daysUntil } from "@/lib/next-action";

// אישור ביצוע ידני (שלב 5 → 6). לפני המועד — חיווי ניטרלי בלבד; מיום ההרצאה — ממתינה לאישור ביצוע,
// עם מספר המשתתפים בפועל (חובה). אותם כללים שהשרת אוכף; אין מעבר אוטומטי לשלב ״התקיימה״.
export default function HeldStep({ hasLecturer, date, busy, onConfirm }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const info = !hasLecturer
    ? "לא שובץ מרצה להרצאה"
    : !date
    ? "לא נקבע מועד להרצאה. אם ההרצאה התקיימה, יש לעדכן את המועד בפרטי ההזמנה"
    : daysUntil(date) > 0
    ? "ניתן לאשר את ביצוע ההרצאה לאחר המועד המתוכנן"
    : "";

  const submit = async () => {
    if (!/^\d+$/.test(value.trim())) return setError("יש להזין את מספר המשתתפים בפועל");
    setError("");
    const res = await onConfirm(Number(value));
    if (res && !res.ok && res.error) setError(res.error);
  };

  if (info) {
    return (
      <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <CalendarClock className="h-4 w-4 shrink-0 text-board-ops" aria-hidden="true" /> {info}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-board-ops">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> ממתינה לאישור ביצוע
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-[12rem] flex-1 space-y-1">
          <span className="block text-[12.5px] font-semibold text-foreground">משתתפים בפועל <span className="text-destructive">*</span></span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={value}
            onChange={(e) => { setValue(e.target.value); if (error) setError(""); }}
            aria-invalid={!!error}
            className={`h-10 w-full rounded-lg border bg-card px-3 text-[15px] focus:border-primary focus:outline-none ${error ? "border-destructive" : "border-border"}`}
          />
        </label>
        <button type="button" onClick={submit} disabled={!!busy} className="btn-primary h-10 text-[14px]">
          {busy === "held" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          סימון הרצאה כהתקיימה
        </button>
      </div>
      {error && <p className="text-[12px] font-medium text-destructive">{error}</p>}
    </div>
  );
}