// היסטוריית טיפול: רק אירועים מתועדים שכבר קיימים בפנייה — קבלת הפנייה וסימון «השיחה התקיימה».
// תצוגה בלבד: אין כאן רשומות חדשות, סטטוסים או שמירה.
const SOURCE = { website: "דרך טופס האתר", phone: "בטלפון", email: "באימייל", whatsapp: "בוואטסאפ" };

// מועד יצירת הרשומה מגיע לפעמים בלי אזור זמן — הוא תמיד UTC.
export const toDate = (s) => new Date(/(Z|[+-]\d\d:?\d\d)$/i.test(s) ? s : `${s}Z`);
const DAY = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric" });
const TIME = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit", hour12: false });

export const fmtDate = (s) => DAY.format(toDate(s));
export const fmtDateTime = (s) => {
  const d = toDate(s);
  return `${DAY.format(d)} · ${TIME.format(d)}`;
};

// מהחדש לישן.
export function treatmentEventsOf(o) {
  const events = [];
  if (o?.callCompletedAt) events.push({ key: "call", at: o.callCompletedAt, title: "שיחה עם הלקוח", detail: "סומן «השיחה התקיימה»" });
  if (o?.createdDate) events.push({ key: "created", at: o.createdDate, title: "הפנייה התקבלה", detail: SOURCE[o.source] || "" });
  return events.sort((a, b) => toDate(b.at) - toDate(a.at)).map((e) => ({ ...e, when: fmtDateTime(e.at) }));
}