// חלוקת שדות הטופס הציבורי לשלושה אזורים, לפי לאן כל שדה נכנס בפנייה.
const CONTACT = ["full_name", "customer_type", "email", "phone", "org_name"];
const MATCH = ["requested_topic"];

export const FORM_SECTIONS = [
  { key: "contact", title: "פרטי התקשרות", subtitle: "איך נוכל לחזור אליכם" },
  { key: "match", title: "בואו נמצא את המרצה המתאים", subtitle: "ספרו לנו מה חשוב לכם, ונתאים את המרצה וההרצאה" },
  { key: "lecture", title: "פרטי ההרצאה", subtitle: "מתי, איפה ולמי" },
];

export function sectionOf(field) {
  if (CONTACT.includes(field.maps_to) || ["email", "phone"].includes(field.type)) return "contact";
  if (MATCH.includes(field.maps_to) || ["values", "lecturer"].includes(field.type)) return "match";
  return "lecture";
}

// האזורים עם השדות שלהם, בסדר שנקבע בהגדרות. אזור ריק לא מוצג.
export const groupFields = (fields) =>
  FORM_SECTIONS.map((s) => ({ ...s, fields: fields.filter((f) => sectionOf(f) === s.key) })).filter((s) => s.fields.length);