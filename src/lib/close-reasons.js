// סיבות לסגירת פנייה — מקור אחד לחלון הביטול, ל״לא רלוונטי״ ולמסך ״הרצאות״ (לשונית ״לא יצאו לפועל״).
// הקבוצות הן תצוגה בלבד: בנתונים נשמרת רק הסיבה (loss_reason), או not_held_reason כשההרצאה לא התקיימה.
import { labelOf } from "@/lib/enum-labels";

export const CLOSE_GROUPS = [
  { key: "client", label: "הלקוח", reasons: ["client_cancelled", "budget", "stopped_responding", "alternative_content", "ordered_internally", "bureaucracy"], notHeld: ["client_cancelled"] },
  { key: "ours", label: "אצלנו", reasons: ["no_lecturer_found", "lecturer_cancelled", "mismatch", "internal_gap_restart"], notHeld: ["lecturer_cancelled"] },
  { key: "void", label: "לא פנייה אמיתית", reasons: ["opened_by_mistake"], notHeld: [] },
];
export const LOSS_REASONS = CLOSE_GROUPS.flatMap((g) => g.reasons);
export const CLOSE_NOTE_MAX = 500;
export const lossOptions = (group) => group.reasons.map((value) => ({ value, label: labelOf("loss_reason", value) }));
