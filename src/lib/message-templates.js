// תבניות ההודעות אחרי שיבוץ — נערכות במסך ״הגדרות״ ונשמרות ב-MessageTemplate.
// בכל שליחה ניר עדיין רואה את ההודעה המלאה ויכול לשנות אותה להזדמנות הזו בלבד, לפני השליחה.
import { ASSIGN_VARS, DEFAULT_EMAIL_SUBJECT, DEFAULT_EMAIL_BODY, DEFAULT_WA_ASSIGN } from "@/lib/assignment-template";
import { fillWaTemplate } from "@/lib/whatsapp-template";

export const CLIENT_VARS = [
  { key: "שם_איש_קשר", label: "שם איש הקשר" },
  { key: "ארגון", label: "ארגון" },
  { key: "מרצה", label: "שם המרצה" },
  { key: "נושא", label: "נושא" },
  { key: "תאריך", label: "תאריך" },
  { key: "שעה", label: "שעה" },
  { key: "מיקום", label: "מיקום" },
  { key: "מחיר", label: "המחיר ללקוח" },
];

export const DEFAULT_CLIENT_SUBJECT = "ההרצאה שלכם שובצה ותואמה · {{תאריך}}";
export const DEFAULT_CLIENT_BODY = [
  "שלום {{שם_איש_קשר}},",
  "שמחים לעדכן שההרצאה עבור {{ארגון}} שובצה ותואמה",
  "המרצה: {{מרצה}}",
  "נושא: {{נושא}}",
  "מועד: {{תאריך}} בשעה {{שעה}}",
  "מיקום: {{מיקום}}",
  "מחיר: {{מחיר}}",
  "נשמח לעמוד לשירותכם בכל שאלה",
  "צוות RESTART",
].join("\n");

// הסדר כאן הוא הסדר במסך ההגדרות.
export const TEMPLATES = {
  assignment_whatsapp: {
    title: "WhatsApp למרצה אחרי שיבוץ", who: "למרצה", vars: ASSIGN_VARS,
    body: DEFAULT_WA_ASSIGN, hasSubject: false,
  },
  assignment_email: {
    title: "מייל זימון ליומן למרצה", who: "למרצה", vars: ASSIGN_VARS,
    subject: DEFAULT_EMAIL_SUBJECT, body: DEFAULT_EMAIL_BODY, hasSubject: true,
  },
  client_confirmation_email: {
    title: "מייל אישור שיבוץ ללקוח", who: "ללקוח", vars: CLIENT_VARS,
    subject: DEFAULT_CLIENT_SUBJECT, body: DEFAULT_CLIENT_BODY, hasSubject: true,
  },
};
export const TEMPLATE_KEYS = Object.keys(TEMPLATES);

export const defaultTemplate = (key) => ({ subject: TEMPLATES[key].subject || "", body: TEMPLATES[key].body });

// תבנית שמורה, או ברירת המחדל כשאין.
export const templateOf = (key, saved) => ({
  subject: TEMPLATES[key].hasSubject ? saved?.subject || TEMPLATES[key].subject : "",
  body: saved?.body || TEMPLATES[key].body,
});

const VAR = /\{\{\s*([^}]+?)\s*\}\}/g;

// מילוי תבנית לפי שורות: שורה מהסוג ״מיקום: {{מיקום}}״ שכל המשתנים בה ריקים — לא מופיעה.
// שורות אחרות נשארות, ומפרידים שנשארו בקצה (״ · ״) מוסרים.
export function fillLines(template, values) {
  return (template || "").split("\n").flatMap((line) => {
    const keys = [...line.matchAll(VAR)].map((m) => m[1]).filter((k) => k in values);
    const empty = keys.length > 0 && keys.every((k) => !String(values[k] ?? "").trim());
    const labelled = /:/.test(line.split("{{")[0]);
    if (empty && labelled) return [];
    return [tidy(fillWaTemplate(line, values))];
  }).join("\n");
}

const tidy = (s) => s.replace(/\s+·\s*$/, "").replace(/^\s*·\s+/, "").replace(/ {2,}/g, " ").replace(/ ,/g, ",").replace(/ בשעה\s*$/, "");
