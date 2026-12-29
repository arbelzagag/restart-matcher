import { formFromRecord, assignMissingOf } from "@/lib/inquiry";

// שער השיבוץ הסופי — אותה בדיקה שהשרת אוכף, מיוצאת כדי שתהיה ניתנת לבדיקה ישירה.
// שיבוץ מותר רק כשיש מחיר שסוכם עם הלקוח (או סימון מפורש ״ללא חיוב״), מספר משתתפים וקהל יעד,
// ושניר אישר שהלקוח אישר את הפרטים.
// מחזיר אובייקט שגיאות (כמו שאר שכבת השמירה) או null כשאפשר לשבץ.
// היום לפי שעון ישראל, YYYY-MM-DD.
const todayIL = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
const dmy = (d) => d.split("-").reverse().join("/");

// מועד שכבר עבר — אין לשבץ אליו. ביום ההרצאה עצמו עדיין אפשר.
export function pastDateError(day) {
  const d = String(day || "").slice(0, 10);
  return d && d < todayIL() ? `מועד ההרצאה (${dmy(d)}) כבר עבר. יש לקבוע מועד חדש לפני השיבוץ` : null;
}

export function assignGate(opp, { noCharge, clientApproved } = {}) {
  const past = pastDateError(opp.confirmed_datetime || opp.requested_date);
  if (past) return { _form: past };
  const free = noCharge === true || opp.no_client_charge === true || opp.is_volunteer === true;
  if (opp.quoted_amount == null && !free)
    return { quoted_amount: "לפני שיבוץ סופי יש להזין מחיר שסוכם עם הלקוח, או לסמן ״ללא חיוב ללקוח״" };
  const missing = assignMissingOf(formFromRecord(opp));
  if (missing.length) return { _form: assignMissingMessage(missing) };
  if (clientApproved !== true) return { _form: "יש לאשר שהלקוח אישר את הפרטים המוצגים" };
  return null;
}

export const assignMissingMessage = (missing) => `לפני שיבוץ סופי נדרש להשלים: ${missing.map((f) => f.label).join(", ")}`;

// תצוגת הלוח / תיק הפנייה: יש החלטת מחיר (מחיר, ״ללא חיוב״ או התנדבות) — אחרת אי אפשר לשבץ.
export const hasPriceDecision = ({ fee, noClientCharge, isVolunteer }) =>
  (fee != null && String(fee).trim() !== "") || noClientCharge === true || isVolunteer === true;
