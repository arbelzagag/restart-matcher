// נוסח הודעת הוואטסאפ למרצים — טקסט חופשי עם משתנים בפורמט {{...}}.
export const DEFAULT_WA_TEMPLATE = "היי {{שם_מרצה}}, יש לך הרצאה חדשה במערכת, אפשר לאשר זמינות כאן: {{קישור}}";

export const WA_VARS = [
  { key: "שם_מרצה", label: "שם המרצה" },
  { key: "ארגון", label: "ארגון" },
  { key: "תאריך", label: "תאריך" },
  { key: "שעה", label: "שעה" },
  { key: "קישור", label: "קישור לאפליקציה" },
];

const fmtDate = (d) => (d ? d.split("-").reverse().join("/") : "");

export function waValuesOf(form, lecturerName, origin) {
  return {
    "שם_מרצה": lecturerName || "",
    "ארגון": form.orgName || "",
    // בקשה עם מועד פתוח — בלי תאריך או שעה.
    "תאריך": form.date && form.time ? fmtDate(form.date) : "מועד פתוח, ייקבע בהמשך",
    "שעה": form.date && form.time ? form.time : "",
    "קישור": `${origin}/lecturer/requests`,
  };
}

// נושא ההרצאה הוסר: נוסח שנשמר בעבר עם {{נושא}} נשלח בלעדיו — שורת ״נושא: …״ יורדת כולה, ובתוך משפט רק הקטע שלו.
const withoutTopic = (t) => t
  .replace(/^[ \t]*נושא:[ \t]*\{\{\s*נושא\s*\}\}[ \t]*(\n|$)/gm, "")
  .replace(/[ :·,]*(?:בנושא |נושא:? )?\{\{\s*נושא\s*\}\}/g, "");

// מחליף כל {{משתנה}} מוכר בערך שלו; משתנה לא מוכר נשאר כמו שהוא.
export function fillWaTemplate(template, values) {
  return withoutTopic(template || "").replace(/\{\{\s*([^}]+?)\s*\}\}/g, (m, k) => (k in values ? values[k] : m));
}