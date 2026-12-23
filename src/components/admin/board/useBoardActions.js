import { toast } from "sonner";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { adminSaveInquiry, adminInquiryStage, adminMarkNotHeld, adminMarkLecturerCancelled, adminUnmarkLecturerCancelled, adminReopenInquiry } from "@/lib/inquiry-fns";

const firstError = (errors) => Object.values(errors || {})[0];

// פעולות ששומרות נתונים ישירות מהלוח. כל פעולה עוברת באותה שכבת שמירה של מסך הפנייה,
// ואחריה הלוח נטען מחדש — כך הכרטיס עובר עמודה (או יוצא מהלוח) והפנייה מציגה את המצב החדש.
export function useBoardActions() {
  const { reload } = useOpportunityStore();
  const run = async (call, ok, failTitle, toastOptions) => {
    const res = await call().catch(() => ({ ok: false, errors: { _form: "בדקו את החיבור ונסו שוב" } }));
    if (res?.ok === false) {
      const error = firstError(res.errors);
      toast.error(failTitle, { description: error });
      return { ok: false, error, errors: res.errors };
    }
    toast.success(ok, toastOptions);
    await reload();
    return { ok: true };
  };
  return {
    // השלמה מהירה מהכרטיס — אותה שמירה ואותם אימותים של מסך הפנייה.
    saveMissing: (o, form) =>
      run(() => adminSaveInquiry({ data: { id: String(o.id), form } }), "הפרטים נשמרו", "השמירה נכשלה"),
    // התקיימה — עם מספר המשתתפים בפועל (חובה לפי כללי השמירה).
    markHeld: (o, attendees) =>
      run(() => adminInquiryStage({ data: { id: String(o.id), action: "set", stage: 6, actual_attendees: attendees } }),
        "ההרצאה סומנה כהתקיימה", "ההרצאה לא סומנה כהתקיימה"),
    markNotHeld: (o, reason) =>
      run(() => adminMarkNotHeld({ data: { id: String(o.id), reason } }), "ההרצאה סומנה כלא התקיימה", "הסימון לא נשמר"),
    // סומן בטעות? ״ביטול״ בהודעה מחזיר את המרצה למצב משובץ ומאשר.
    markLecturerCancelled: (o) =>
      run(() => adminMarkLecturerCancelled({ data: { id: String(o.id) } }), "סומן שהמרצה ביטל · השיבוץ בסיכון", "הסימון לא נשמר", {
        duration: 10000,
        action: { label: "ביטול", onClick: () => run(() => adminUnmarkLecturerCancelled({ data: { id: String(o.id) } }), "הסימון בוטל", "ביטול הסימון נכשל") },
      }),
    unmarkLecturerCancelled: (o) =>
      run(() => adminUnmarkLecturerCancelled({ data: { id: String(o.id) } }), "הסימון בוטל · המרצה משובץ", "ביטול הסימון נכשל"),
    // פנייה שנסגרה בטעות — חוזרת למקום שבו הייתה.
    reopen: (o) => run(() => adminReopenInquiry({ data: { id: String(o.id) } }), "הפנייה נפתחה מחדש", "הפתיחה מחדש נכשלה"),
  };
}
