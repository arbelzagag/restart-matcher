import { formFromRecord, assignMissingOf } from "@/lib/inquiry";

// שער השיבוץ הסופי — אותה בדיקה שהשרת אוכף, מיוצאת כדי שתהיה ניתנת לבדיקה ישירה.
// שיבוץ מותר רק כשיש מחיר שסוכם עם הלקוח (או סימון מפורש ״ללא חיוב״), מספר משתתפים וקהל יעד,
// ושניר אישר שהלקוח אישר את הפרטים.
// מחיר הוא שדה חובה, אבל ניר רשאי לעקוף אותו במפורש (priceLater): משבצים עכשיו, והמחיר מסומן כחסר עד שיושלם.
// מחזיר אובייקט שגיאות (כמו שאר שכבת השמירה) או null כשאפשר לשבץ.
export function assignGate(opp, { noCharge, priceLater, clientApproved } = {}) {
  const free = noCharge === true || opp.no_client_charge === true || opp.is_volunteer === true;
  if (opp.quoted_amount == null && !free && priceLater !== true)
    return { quoted_amount: "לפני שיבוץ סופי יש להזין מחיר שסוכם עם הלקוח, לסמן ״ללא חיוב ללקוח״, או לאשר במפורש שהמחיר יושלם בהמשך" };
  const missing = assignMissingOf(formFromRecord(opp));
  if (missing.length) return { _form: assignMissingMessage(missing) };
  if (clientApproved !== true) return { _form: "יש לאשר שהלקוח אישר את הפרטים המוצגים" };
  return null;
}

export const assignMissingMessage = (missing) => `לפני שיבוץ סופי נדרש להשלים: ${missing.map((f) => f.label).join(", ")}`;

// הרצאה ששובצה בלי מחיר ובלי סימון ״ללא חיוב״ / התנדבות — המחיר עדיין חסר ויש להשלים אותו.
export const priceMissing = ({ fee, noClientCharge, isVolunteer }) =>
  (fee == null || String(fee).trim() === "") && noClientCharge !== true && isVolunteer !== true;
