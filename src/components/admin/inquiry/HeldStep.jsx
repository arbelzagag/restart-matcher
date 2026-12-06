import { useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import { daysUntil } from "@/lib/next-action";

const fmtDay = (d) => d.split("-").reverse().join("/");

// הצעד הבא בהזמנה מתוכננת: אישור שההרצאה התקיימה, עם מספר משתתפים בפועל (חובה).
export default function HeldStep({ hasLecturer, date, busy, onConfirm }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const blocker = !hasLecturer
    ? "לא שובץ מרצה להרצאה"
    : !date
    ? "לא נקבע מועד להרצאה. אם ההרצאה התקיימה, עדכנו את המועד בפרטי ההזמנה"
    : daysUntil(date) > 0
    ? `מועד ההרצאה (${fmtDay(date)}) עוד לא הגיע. אם ההרצאה התקיימה במועד אחר, עדכנו את המועד בפרטי ההזמנה`
    : "";

  const submit = async () => {
    if (!/^\d+$/.test(value.trim())) return setError("יש להזין את מספר המשתתפים בפועל");
    setError("");
    const res = await onConfirm(Number(value));
    if (res && !res.ok && res.error) setError(res.error);
  };

  return (
    <div className="mt-5 space-y-3">
      {blocker ? (
        <p className="rounded-xl bg-muted px-3.5 py-3 text-[13px] leading-relaxed text-muted-foreground">{blocker}</p>
      ) : (
        <label className="block space-y-1.5">
          <span className="block text-[13px] font-semibold text-foreground">משתתפים בפועל <span className="text-destructive">*</span></span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={value}
            onChange={(e) => { setValue(e.target.value); if (error) setError(""); }}
            aria-invalid={!!error}
            className={`h-11 w-full rounded-xl border bg-card px-3.5 text-[15px] focus:border-primary focus:outline-none ${error ? "border-destructive" : "border-border"}`}
          />
          {error && <span className="block text-[12px] font-medium text-destructive">{error}</span>}
        </label>
      )}
      <button type="button" onClick={submit} disabled={!!busy || !!blocker} className="btn-primary h-12 w-full text-[15px]">
        {busy === "held" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
        אישור שההרצאה התקיימה
      </button>
    </div>
  );
}