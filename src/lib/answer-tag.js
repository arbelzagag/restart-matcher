// תשובה שניר תיעד בשם המרצה — התגית שמוצגת ליד השם בכל מקום (לוח, תיק הפנייה, היסטוריה).
// invite — בקשת זמינות בצורה המנורמלת של התצוגה: { status, answeredBy, answerChannel, channel }.
const CHANNEL_TEXT = { phone: "בטלפון", whatsapp: "בוואטסאפ", meeting: "בפגישה", other: "בערוץ אחר" };

// ״שיבוץ ישיר״ — הבקשה לא נשלחה מהמערכת, היא נרשמה מתוך שיחה עם המרצה.
// הסימן: ניר תיעד את התשובה באותה שמירה שבה הבקשה ״נשלחה״ (מועד השליחה = מועד התשובה).
// לא לפי ערוץ השליחה — בקשה רגילה שנשלחה בוואטסאפ נושאת גם היא את הערוץ ״whatsapp״.
export const isDirectCheck = (c) => c?.answered_by === "admin" && !!c.sent_at && c.sent_at === c.responded_at;
export const isDirectEntry = (invite) => !!invite?.directEntry;

// null כשהמרצה ענה בעצמו (או עוד לא ענה).
export function answerTagOf(invite) {
  if (invite?.answeredBy !== "admin") return null;
  if (invite.status !== "approved" && invite.status !== "declined") return null;
  const how = CHANNEL_TEXT[invite.answerChannel] || "בשיחה";
  return { text: `${invite.status === "approved" ? "אושר" : "סירב"} ${how} · ניר`, title: "ניר תיעד את התשובה בשם המרצה" };
}
