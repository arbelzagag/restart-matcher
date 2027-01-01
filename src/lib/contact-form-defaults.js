import { phoneError } from "@/lib/phone-countries";
import { emailError, dateError, timeError } from "@/lib/schema/fields";
import { pastDateError, lectureTimeError } from "@/lib/schedule-rules";
import { LEGACY_ATTENDEES_OPTIONS } from "@/lib/schema/enums";

// הגדרות הטופס הציבורי — ברירת מחדל עד שניר שומר גרסה משלו במסך "טופס פנייה".
export const FIELD_TYPES = [
  { value: "text", label: "טקסט קצר" },
  { value: "textarea", label: "טקסט ארוך" },
  { value: "phone", label: "טלפון" },
  { value: "email", label: "אימייל" },
  { value: "date", label: "תאריך" },
  { value: "time", label: "שעה" },
  { value: "select", label: "בחירה מרשימה" },
  { value: "yesno", label: "כן / לא" },
  { value: "radio", label: "בחירה אחת (עיגולים)" },
  { value: "address", label: "כתובת (עם השלמה אוטומטית)" },
  { value: "lecturer", label: "בחירת מרצה (ממאגר המרצים)" },
  { value: "values", label: "ערכים ונושאים (ממאגר המרצים)" },
];

// לאן ערך השדה נכנס בפנייה שנוצרת. שדה בלי שיוך נשמר בהערות הפנייה.
export const MAPS_TO = [
  { value: "", label: "ללא — יישמר בהערות הפנייה" },
  { value: "full_name", label: "שם איש הקשר" },
  { value: "customer_type", label: "עבור מי ההרצאה (לקוח פרטי / ארגון)" },
  { value: "email", label: "אימייל איש הקשר" },
  { value: "phone", label: "טלפון איש הקשר" },
  { value: "org_name", label: "שם הארגון / חברה" },
  { value: "requested_topic", label: "נושא ההרצאה" },
  { value: "requested_date", label: "תאריך מבוקש" },
  { value: "requested_time", label: "שעה מבוקשת" },
  { value: "requested_location", label: "מיקום" },
  { value: "audience_description", label: "תיאור הקהל" },
  { value: "lecture_format", label: "אופן ההרצאה (פיזי / וירטואלי)" },
  { value: "attendees_text", label: "מספר משתתפים" },
  { value: "client_notes", label: "הערות הלקוח" },
];

// שדות ברירת המחדל שנשמרו בעבר בלי שיוך — לאן הם נכנסים בפנייה.
export const MAPS_TO_BY_ID = { format: "lecture_format", attendees: "attendees_text", notes: "client_notes", customer_type: "customer_type", org_name: "org_name" };

// גרסה שמורה של הטופס שעדיין מחזיקה בדיוק את אפשרויות המשתתפים הקודמות (LEGACY_ATTENDEES_OPTIONS)
// מקבלת בטעינה את האפשרויות של ברירת המחדל. אפשרויות שהמנהל שינה בעצמו לא נוגעים בהן.
export { LEGACY_ATTENDEES_OPTIONS };
export function upgradeFormFields(fields, defaults) {
  const fresh = defaults.find((f) => f.id === "attendees");
  const norm = (o) => String(o ?? "").replace(/[\u2010-\u2015\u2212]/g, "-").replace(/\s+/g, "");
  const legacy = (f) => f.type === "select" && (f.id === "attendees" || f.maps_to === "attendees_text") &&
    Array.isArray(f.options) && f.options.length === LEGACY_ATTENDEES_OPTIONS.length &&
    f.options.every((o, i) => norm(o) === norm(LEGACY_ATTENDEES_OPTIONS[i]));
  return fresh ? fields.map((f) => (legacy(f) ? { ...f, options: [...fresh.options] } : f)) : fields;
}

// עבור מי ההרצאה — לקוח פרטי לא נדרש לשם ארגון.
export const PRIVATE_CUSTOMER = "לקוח פרטי";
// לקוח פרטי — גם כשהאפשרות נכתבה אחרת בעורך הטופס (״פרטי״, ״לקוח פרטי / משפחה״).
export const isPrivateChoice = (v) => typeof v === "string" && (v.trim() === PRIVATE_CUSTOMER || v.includes("פרטי"));
// השדה לפי השיוך שלו, ואם אין שיוך — לפי המזהה (טופס שנערך בעורך).
const targetOf = (f) => f.maps_to || MAPS_TO_BY_ID[f.id] || "";
export const CUSTOMER_TYPE_FIELD = { id: "customer_type", label: "עבור מי מיועדת ההרצאה?", type: "radio", required: true, options: [PRIVATE_CUSTOMER, "ארגון / חברה"], maps_to: "customer_type" };

// השדות הפעילים לפי התשובות: שדה שם הארגון נפתח רק אחרי בחירת "ארגון / חברה", מיד מתחת לבחירה.
export const VIRTUAL_FORMAT = "וירטואלי";
const isFormatField = (f) => f.maps_to === "lecture_format" || (!f.maps_to && MAPS_TO_BY_ID[f.id] === "lecture_format");

// בהרצאה וירטואלית אין צורך במיקום — השדה מוסתר.
export function activeFields(fields, answers) {
  const formatField = fields.find(isFormatField);
  if (formatField && answers[formatField.id] === VIRTUAL_FORMAT) fields = fields.filter((f) => !isAddressField(f));
  const typeField = fields.find((f) => targetOf(f) === "customer_type");
  if (!typeField) return fields;
  const org = fields.filter((f) => targetOf(f) === "org_name");
  const rest = fields.filter((f) => targetOf(f) !== "org_name");
  const choice = answers[typeField.id];
  if (!choice || isPrivateChoice(choice)) return rest;
  const at = rest.indexOf(typeField) + 1;
  return [...rest.slice(0, at), ...org, ...rest.slice(at)];
}

export const DEFAULT_FORM = {
  title: "הזמנת הרצאה מ-RESTART",
  description: "השאירו פרטים ונחזור אליכם בהקדם לתיאום ההרצאה",
  submit_label: "שליחת פנייה",
  success_message: "תודה! הפנייה התקבלה ונחזור אליכם בהקדם",
  fields: [
    { id: "full_name", label: "שם מלא", type: "text", required: true, maps_to: "full_name" },
    CUSTOMER_TYPE_FIELD,
    { id: "email", label: "אימייל", type: "email", required: true, maps_to: "email" },
    { id: "phone", label: "טלפון", type: "phone", required: true, maps_to: "phone" },
    { id: "org_name", label: "שם הארגון / חברה", type: "text", required: true, maps_to: "org_name" },
    { id: "topic", label: "נושא ההרצאה המבוקש", type: "text", required: false, maps_to: "requested_topic" },
    { id: "values", label: "אילו ערכים חשוב לכם שההרצאה תעביר? (עד 5)", type: "values", required: true, maps_to: "" },
    { id: "date", label: "תאריך מועדף", type: "date", required: false, maps_to: "requested_date" },
    { id: "time", label: "שעה מועדפת", type: "time", required: false, maps_to: "requested_time" },
    { id: "lecturer", label: "יש מרצה שהייתם רוצים לשמוע?", type: "lecturer", required: false, maps_to: "" },
    { id: "format", label: "אופן ההרצאה", type: "radio", required: true, options: ["פיזי", "וירטואלי"], maps_to: "" },
    { id: "location", label: "מיקום ההרצאה", type: "address", required: true, maps_to: "requested_location" },
    { id: "attendees", label: "מספר משתתפים משוער", type: "select", required: true, options: ["עד 49", "50-99", "100-149", "150-199", "200 ומעלה"], maps_to: "" },
    { id: "audience", label: "ספרו לנו על הקהל", type: "textarea", required: true, maps_to: "audience_description" },
    { id: "notes", label: "הערות נוספות", type: "textarea", required: false, maps_to: "" },
  ],
};

// אימייל וטלפון של איש הקשר, מספר המשתתפים ותיאור הקהל — תמיד חובה, גם בטופס ששמור בהגדרות ישנות.
const ALWAYS_REQUIRED = ["email", "phone", "requested_location", "attendees_text", "audience_description"];
export const isFieldRequired = (f) => !!f.required || f.type === "values" || ALWAYS_REQUIRED.includes(targetOf(f));

export const MAX_LECTURERS = 3;
export const MAX_VALUES = 5;

// הטופס כפי שמוצג ונבדק: המגבלה בכותרת שדה הערכים לפי MAX_VALUES.
export const normalizeFields = (fields) =>
  fields
    .map((f) => (f.type === "values" ? { ...f, label: String(f.label || "").replace(/עד\s*\d+/, `עד ${MAX_VALUES}`) } : f));

// שדה כתובת: הכתובת שנבחרה מההצעות נשמרת לצד הטקסט, במפתחות נלווים.
export const isAddressField = (f) => f.type === "address" || f.maps_to === "requested_location";
export const placeKey = (fieldId) => `${fieldId}__place`;
// "מזהה;קו רוחב;קו אורך" של ההצעה שנבחרה.
export const encodePlace = (s) => (s ? `${s.placeId};${s.lat};${s.lng}` : "");

// בחירת מרצים — רשימת מזהים (עד 3).
export const lecturerIdsOf = (v) => (Array.isArray(v) ? v : v ? [v] : []);
// אפשרות "נבחר יחד" בבחירת המרצים — במקום מרצים ספציפיים.
export const CHOOSE_TOGETHER = { id: "__together", name: "שנחשוב על זה ביחד?" };

// בדיקת הטופס — משותפת לדפדפן ולשרת. מחזירה { [fieldId]: הודעה }.
export function validateAnswers(fields, answers, lecturers = [], values = []) {
  const errors = {};
  for (const f of activeFields(fields, answers)) {
    if (f.type === "values") {
      const ids = lecturerIdsOf(answers[f.id]);
      // לפחות ערך אחד (השדה תמיד חובה) ועד MAX_VALUES — לא חייבים בדיוק MAX_VALUES.
      if (!ids.length && isFieldRequired(f)) errors[f.id] = "יש לבחור לפחות ערך אחד";
      else if (ids.length > MAX_VALUES) errors[f.id] = `אפשר לבחור עד ${MAX_VALUES} ערכים`;
      else if (ids.some((id) => !values.some((v) => v.id === id))) errors[f.id] = "יש לבחור ערכים מהרשימה";
      continue;
    }
    if (f.type === "lecturer") {
      const all = lecturerIdsOf(answers[f.id]);
      const ids = all.filter((id) => id !== CHOOSE_TOGETHER.id);
      if (f.required && !all.length) errors[f.id] = "יש לבחור לפחות מרצה אחד";
      else if (ids.length > MAX_LECTURERS) errors[f.id] = `אפשר לבחור עד ${MAX_LECTURERS} מרצים`;
      else if (ids.some((id) => !lecturers.some((l) => l.id === id))) errors[f.id] = "יש לבחור מרצים מהרשימה";
      continue;
    }
    const v = String(answers[f.id] ?? "").trim();
    if (isFieldRequired(f) && !v) errors[f.id] = f.type === "phone" ? "יש להזין מספר טלפון" : f.type === "email" ? "יש להזין כתובת אימייל" : "שדה חובה";
    else if (v && f.type === "email" && emailError(v)) errors[f.id] = emailError(v);
    else if (v && f.type === "phone" && phoneError(v)) errors[f.id] = phoneError(v);
    else if (v && f.type === "date" && dateError(v)) errors[f.id] = dateError(v);
    else if (v && f.type === "time" && timeError(v)) errors[f.id] = timeError(v);
    // הרצאה: לא בתאריך שעבר, ורק בין 08:00 ל-23:00.
    else if (v && f.type === "date" && pastDateError(v)) errors[f.id] = pastDateError(v);
    else if (v && f.type === "time" && lectureTimeError(v)) errors[f.id] = lectureTimeError(v);
    else if (v && f.type === "yesno" && !(f.options?.length ? f.options : ["כן", "לא"]).includes(v)) errors[f.id] = "יש לבחור מהרשימה";
    else if (v && (f.type === "select" || f.type === "radio") && !(f.options || []).includes(v)) errors[f.id] = "יש לבחור מהרשימה";
  }
  return errors;
}