// שדות שאדמין מוסיף בעצמו בתוך הכרטיס. משותף למסך ולשרת.
export const FIELD_TYPES = [
  { value: "text", label: "טקסט קצר" },
  { value: "long_text", label: "טקסט ארוך" },
  { value: "number", label: "מספר" },
  { value: "date", label: "תאריך" },
  { value: "boolean", label: "כן / לא" },
  { value: "choice", label: "בחירה מרשימה" },
];
// האזורים שאפשר להוסיף להם שדות. פרטי תשלום ובנק לא כאן, בכוונה.
export const LECTURER_SECTIONS = ["personal", "professional"];
export const MAX_LABEL = 60;
export const MAX_OPTIONS = 30;
export const MAX_VALUE = 2000;

const validDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;

// שגיאה בעברית, או null כשהערך תקין. ריק תמיד תקין. current: בחירה שכבר נשמרה והוסרה מאז מהאפשרויות.
export function valueError(field, value, current) {
  if (!value) return null;
  if (value.length > MAX_VALUE) return `עד ${MAX_VALUE} תווים`;
  if (field.type === "number" && !Number.isFinite(Number(value))) return "צריך לכתוב מספר";
  if (field.type === "date" && !validDate(value)) return "תאריך לא תקין";
  if (field.type === "boolean" && value !== "true" && value !== "false") return "צריך לבחור כן או לא";
  if (field.type === "choice" && !field.options.includes(value) && value !== current) return "צריך לבחור מהרשימה";
  return null;
}

export function displayValue(field, value) {
  if (!value) return "";
  if (field.type === "boolean") return value === "true" ? "כן" : "לא";
  if (field.type === "date") return value.split("-").reverse().join("/");
  return value;
}
