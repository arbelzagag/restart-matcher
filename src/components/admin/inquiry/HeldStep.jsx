import { useState } from "react";
import { Loader2, CalendarClock } from "lucide-react";
import { daysUntil } from "@/lib/next-action";
import CancelReasonPicker from "@/components/admin/CancelReasonPicker";

// מיום ההרצאה (שלב 5 → 6): ״ההרצאה התקיימה?״ — התקיימה, עם מספר המשתתפים בפועל (חובה), או לא התקיימה,
// עם סיבת ביטול מאותה רשימה כמו ״ביטול הרצאה״ (אם רק המרצה לא יכול — משבצים מרצה אחר, וההרצאה מתקיימת).
// אותם כללים שהשרת אוכף; אין מעבר אוטומטי לשלב ״התקיימה״.
export default function HeldStep({ hasLecturer, date, busy, onConfirm, onNotHeld }) {
  const [value, setValue] = useState("");
  const [asking, setAsking] = useState(false);
  // ברוב המקרים הלקוח הוא שמבטל — מסומן מראש, ואפשר לשנות.
  const [reason, setReason] = useState("client_cancelled");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const info = !hasLecturer
    ? "לא שובץ מרצה להרצאה"
    : !date
    ? "לא נקבע מועד להרצאה. אם ההרצאה התקיימה, יש לעדכן את המועד בפרטי ההזמנה"
    : daysUntil(date) > 0
    ? "ניתן לאשר את ביצוע ההרצאה לאחר המועד המתוכנן"
    : "";
  if (info) {
    return (
      <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <CalendarClock className="h-4 w-4 shrink-0 text-board-ops" aria-hidden="true" /> {info}
      </p>
    );
  }

  const valid = /^\d+$/.test(value.trim());
  const run = async (e, call) => {
    e.preventDefault();
    setError("");
    const res = await call();
    if (res && !res.ok && res.error) setError(res.error);
  };
  const alert = error && <p role="alert" className="text-[13px] font-semibold text-destructive">{error}</p>;

  if (asking) {
    return (
      <form onSubmit={(e) => run(e, () => onNotHeld(reason, note))} className="space-y-3">
        <h2 id="not-held-title" className="text-[17px] font-bold text-foreground">למה לא התקיימה?</h2>
        <CancelReasonPicker value={reason} onChange={setReason} note={note} onNote={setNote} />
        <p className="text-[13px] text-muted-foreground">הפנייה תיסגר. אפשר לפתוח אותה מחדש.</p>
        {alert}
        <div className="flex gap-2">
          <button type="submit" disabled={!reason || !!busy} className="btn-primary h-10 flex-1 justify-center text-[14px]">
            {busy === "not_held" && <Loader2 className="h-4 w-4 animate-spin" />} סגירת הפנייה
          </button>
          <button type="button" onClick={() => { setAsking(false); setError(""); }} disabled={!!busy} className="btn-ghost h-10 px-4 text-[14px]">חזרה</button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={(e) => run(e, () => onConfirm(Number(value)))} className="space-y-3">
      <h2 className="text-[17px] font-bold text-foreground">ההרצאה התקיימה?</h2>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <label htmlFor="held-count" className="text-[14px] font-semibold text-foreground">כמה השתתפו בפועל</label>
        <input id="held-count" type="number" min={0} inputMode="numeric" value={value} placeholder="לדוגמה: 74" onChange={(e) => { setValue(e.target.value); setError(""); }} aria-invalid={!!error || undefined} className="held-input w-36" />
      </div>
      {alert}
      <div className="flex gap-2">
        <button type="submit" disabled={!valid || !!busy} className="btn-primary h-10 flex-1 justify-center text-[14px]">
          {busy === "held" && <Loader2 className="h-4 w-4 animate-spin" />} התקיימה
        </button>
        <button type="button" onClick={() => { setAsking(true); setError(""); }} disabled={!!busy} className="btn-ghost h-10 px-4 text-[14px]">לא התקיימה</button>
      </div>
    </form>
  );
}
