// תשובה שניר תיעד בשם המרצה — התגית שמוצגת ליד השם בכל מקום (לוח, תיק הפנייה, היסטוריה).
// invite — בקשת זמינות בצורה המנורמלת של התצוגה: { status, answeredBy, answerChannel, channel }.
const CHANNEL_TEXT = { phone: "בטלפון", whatsapp: "בוואטסאפ", meeting: "בפגישה", other: "בערוץ אחר" };

// ״שיבוץ ישיר״ — הבקשה לא נשלחה מהמערכת, היא נרשמה מתוך שיחה עם המרצה.
export const isDirectEntry = (invite) => !!CHANNEL_TEXT[invite?.channel];

// null כשהמרצה ענה בעצמו (או עוד לא ענה).
export function answerTagOf(invite) {
  if (invite?.answeredBy !== "admin") return null;
  if (invite.status !== "approved" && invite.status !== "declined") return null;
  const how = CHANNEL_TEXT[invite.answerChannel] || "בשיחה";
  return { text: `${invite.status === "approved" ? "אושר" : "סירב"} ${how} · ניר`, title: "ניר תיעד את התשובה בשם המרצה" };
}
