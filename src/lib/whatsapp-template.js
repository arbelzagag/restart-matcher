// נוסח הודעת הוואטסאפ למרצים — טקסט חופשי עם משתנים בפורמט {{...}}.
export const DEFAULT_WA_TEMPLATE = "היי {{שם_מרצה}}, יש לך הרצאה חדשה במערכת, אפשר לאשר זמינות כאן: {{קישור}}";

export const WA_VARS = [
  { key: "שם_מרצה", label: "שם המרצה" },
  { key: "ארגון", label: "ארגון" },
  { key: "נושא", label: "נושא" },
  { key: "תאריך", label: "תאריך" },
  { key: "שעה", label: "שעה" },
  { key: "קישור", label: "קישור לאפליקציה" },
];

const fmtDate = (d) => (d ? d.split("-").reverse().join("/") : "");

// קישור ישיר לבקשת הזמינות באזור המרצה (נפתחת ישר על הבקשה), או לרשימת הבקשות כשאין מזהה.
export const requestLink = (origin, checkId) => `${origin}/lecturer/requests${checkId ? `?request=${encodeURIComponent(checkId)}` : ""}`;
// קישור ישיר ללוח ההרצאות של המרצה — אחרי שיבוץ.
export const lecturesLink = (origin) => `${origin}/lecturer/lectures`;

export function waValuesOf(form, lecturerName, origin) {
  return {
    "שם_מרצה": lecturerName || "",
    "ארגון": form.orgName || "",
    "נושא": form.topic || "",
    // בקשה עם מועד פתוח — בלי תאריך או שעה.
    "תאריך": form.date && form.time ? fmtDate(form.date) : "מועד פתוח, ייקבע בהמשך",
    "שעה": form.date && form.time ? form.time : "",
    "קישור": origin === null ? "{{קישור}}" : requestLink(origin),
  };
}

// מחליף כל {{משתנה}} מוכר בערך שלו; משתנה לא מוכר נשאר כמו שהוא.
export function fillWaTemplate(template, values) {
  return (template || "").replace(/\{\{\s*([^}]+?)\s*\}\}/g, (m, k) => (k in values ? values[k] : m));
}