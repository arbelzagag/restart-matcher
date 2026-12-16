// הסברים קצרים מתחת לשדות הטופס הציבורי — עוזרים למלא נכון ולאסוף מידע שמשמש להתאמת מרצה.
// ללא נקודות בטקסט המוצג (פסיקים בלבד).
const BY_MAPS_TO = {
  full_name: "שם איש הקשר שאיתו נתאם את ההרצאה",
  org_name: "שם הארגון, החברה או הקבוצה שמזמינה את ההרצאה",
  requested_date: "אם עוד אין תאריך סגור, אפשר להשאיר ריק ולציין טווח בהערות",
  requested_time: "שעת התחלה משוערת",
  audience_description: "למשל: גילאים, תפקידים, רקע, ומה מעסיק את הקהל כרגע",
};
const BY_ID = {
  attendees: "הערכה מספיקה, זה עוזר לנו להתאים את סגנון ההרצאה",
  notes: "כל דבר נוסף שחשוב שנדע: אירוע מיוחד, תקציב, דרישות נגישות",
};

export const hintFor = (field) => BY_MAPS_TO[field.maps_to] || BY_ID[field.id] || "";

// טקסט בתוך השדה — דוגמה קצרה במקום שורת הסבר.
const PLACEHOLDER_BY_MAPS_TO = {
  requested_topic: "אם כבר יש לכם כיוון, כתבו אותו כאן",
};

export const placeholderFor = (field) => PLACEHOLDER_BY_MAPS_TO[field.maps_to] || undefined;