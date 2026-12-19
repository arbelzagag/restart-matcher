import { formFromRecord, assignMissingOf } from "@/lib/inquiry";

// שער השיבוץ הסופי — אותה בדיקה שהשרת אוכף, מיוצאת כדי שתהיה ניתנת לבדיקה ישירה.
// שיבוץ מותר רק כשיש מחיר שסוכם עם הלקוח (או סימון מפורש ״ללא חיוב״), מספר משתתפים וקהל יעד,
// ושניר אישר שהלקוח אישר את הפרטים.
// מחיר הוא שדה חובה ללא עקיפה: בלי מחיר (או החלטה מפורשת ״ללא חיוב״ / התנדבות) אי אפשר לשבץ ואי אפשר להתקדם לשלב הבא.
// בקשות זמינות עדיין יכולות לצאת בלי מחיר שסוכם (חריגה מפורשת של ניר בשליחה) — החסימה היא בשיבוץ.
// מחזיר אובייקט שגיאות (כמו שאר שכבת השמירה) או null כשאפשר לשבץ.
export function assignGate(opp, { noCharge, clientApproved } = {}) {
  const free = noCharge === true || opp.no_client_charge === true || opp.is_volunteer === true;
  if (opp.quoted_amount == null && !free)
    return { quoted_amount: "אי אפשר לשבץ מרצה בלי מחיר. יש להזין את המחיר שסוכם עם הלקוח, או לסמן ״ללא חיוב ללקוח״" };
  const missing = assignMissingOf(formFromRecord(opp));
  if (missing.length) return { _form: assignMissingMessage(missing) };
  if (clientApproved !== true) return { _form: "יש לאשר שהלקוח אישר את הפרטים המוצגים" };
  return null;
}

export const assignMissingMessage = (missing) => `לפני שיבוץ סופי נדרש להשלים: ${missing.map((f) => f.label).join(", ")}`;

// תצוגת הלוח / תיק הפנייה: יש החלטת מחיר (מחיר, ״ללא חיוב״ או התנדבות) — אחרת אי אפשר לשבץ.
export const hasPriceDecision = ({ fee, noClientCharge, isVolunteer }) =>
  (fee != null && String(fee).trim() !== "") || noClientCharge === true || isVolunteer === true;
