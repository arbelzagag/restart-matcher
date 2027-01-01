// תבניות הודעות השיבוץ למרצה — משתנים בפורמט {{...}} שמתמלאים מפרטי ההרצאה.
export { fillWaTemplate as fillTemplate } from "@/lib/whatsapp-template";

export const ASSIGN_VARS = [
  { key: "שם_מרצה", label: "שם המרצה" },
  { key: "ארגון", label: "ארגון" },
  { key: "נושא", label: "נושא" },
  { key: "תאריך", label: "תאריך" },
  { key: "שעה", label: "שעה" },
  { key: "מיקום", label: "מיקום" },
  { key: "איש_קשר", label: "איש קשר" },
  { key: "שכר", label: "תגמול למרצה" },
  { key: "קישור", label: "קישור ללוח ההרצאות של המרצה" },
];

export const DEFAULT_EMAIL_SUBJECT = "זימון להרצאה: {{נושא}} · {{תאריך}}";
export const DEFAULT_EMAIL_BODY = [
  "שלום {{שם_מרצה}},",
  "שובצת להרצאה עבור {{ארגון}}",
  "נושא: {{נושא}}",
  "מועד: {{תאריך}} בשעה {{שעה}}",
  "מיקום: {{מיקום}}",
  "איש קשר: {{איש_קשר}}",
  "שכר ההרצאה: {{שכר}}",
  "כל הפרטים בלוח ההרצאות שלך: {{קישור}}",
  "מצורף זימון ליומן, תודה ובהצלחה!",
  "צוות RESTART",
].join("\n");

// שיבוץ ישיר — ניר כבר סגר את ההרצאה בשיחה עם המרצה, וההודעה מסכמת את מה שסוכם.
export const DEFAULT_WA_DIRECT = "היי {{שם_מרצה}}, כפי שסיכמנו בשיחה, הנה פרטי ההרצאה עבור {{ארגון}}: נושא {{נושא}}, ב-{{תאריך}} בשעה {{שעה}}, {{מיקום}}. זימון ליומן נשלח אליך במייל, תודה!";
export const DEFAULT_WA_ASSIGN = "היי {{שם_מרצה}}, שובצת להרצאה עבור {{ארגון}} בנושא {{נושא}}, ב-{{תאריך}} בשעה {{שעה}}, {{מיקום}}, זימון ליומן נשלח אליך במייל. כל הפרטים כאן: {{קישור}} תודה!";

const fmtDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");

// ערכי המשתנים מרשומות ההרצאה. iso = תאריך ושעה לזימון היומן.
// origin — כתובת האפליקציה, לקישור הישיר ללוח ההרצאות של המרצה.
export function assignmentValuesOf(opp, lecturer, account, contact, origin = "") {
  const date = opp.confirmed_datetime ? opp.confirmed_datetime.slice(0, 10) : opp.requested_date || "";
  const time = opp.confirmed_datetime && opp.confirmed_datetime.length > 15 ? opp.confirmed_datetime.slice(11, 16) : opp.requested_time || "";
  return {
    values: {
      "שם_מרצה": lecturer?.full_name || "",
      "ארגון": account?.account_name || "",
      // שם הפנייה הוא שם הארגון — בלי נושא כותבים "טרם נקבע" ולא את שם הארגון פעם נוספת.
      "נושא": opp.requested_topic || "טרם הושלם",
      "תאריך": fmtDate(date),
      "שעה": time,
      "מיקום": opp.lecture_format === "virtual" ? "וירטואלי" : opp.confirmed_location || opp.requested_location || "",
      "איש_קשר": [contact?.full_name, contact?.phone].filter(Boolean).join(" · "),
      // למרצה — השכר שלו בלבד, לעולם לא המחיר שהלקוח משלם.
      "שכר": opp.is_volunteer === true ? "התנדבות" : opp.lecturer_fee != null ? `₪${Number(opp.lecturer_fee).toLocaleString("he-IL")}` : "ייקבע בתיאום",
      "קישור": `${origin}/lecturer/lectures`,
    },
    date,
    time,
  };
}