import { toast } from "sonner";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { adminSaveInquiry, adminInquiryStage, adminMarkNotHeld, adminMarkLecturerCancelled } from "@/lib/inquiry-fns";

const firstError = (errors) => Object.values(errors || {})[0];

// פעולות ששומרות נתונים ישירות מהלוח. כל פעולה עוברת באותה שכבת שמירה של מסך הפנייה,
// ואחריה הלוח נטען מחדש — כך הכרטיס עובר עמודה (או יוצא מהלוח) והפנייה מציגה את המצב החדש.
export function useBoardActions() {
  const { reload } = useOpportunityStore();
  const run = async (call, ok, failTitle) => {
    const res = await call().catch(() => ({ ok: false, errors: { _form: "בדקו את החיבור ונסו שוב" } }));
    if (res?.ok === false) {
      const error = firstError(res.errors);
      toast.error(failTitle, { description: error });
      return { ok: false, error, errors: res.errors };
    }
    toast.success(ok);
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
    markLecturerCancelled: (o) =>
      run(() => adminMarkLecturerCancelled({ data: { id: String(o.id) } }), "סומן שהמרצה ביטל · השיבוץ בסיכון", "הסימון לא נשמר"),
  };
}
