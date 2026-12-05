// עמוד פנייה: פרטי ההזמנה, מה אושר (V), מה חסר, ומיפוי לשמירה. משותף לדפדפן ולשרת.
// V = הפרט סוכם/אושר מול הלקוח — לא רק שהוזן. ערך שנמחק מאבד את ה-V שלו.

export const FORMATS = [
  { value: "physical", label: "פיזי" },
  { value: "virtual", label: "וירטואלי" },
];
export const FORMAT_BY_LABEL = { "פיזי": "physical", "וירטואלי": "virtual" };

export const GROUPS = [
  {
    title: "הלקוח",
    fields: [
      { key: "orgName", label: "ארגון", placeholder: "שם הארגון או החברה" },
      { key: "contactName", label: "איש קשר", placeholder: "שם מלא" },
      { key: "phone", label: "טלפון", placeholder: "050-1234567", ltr: true },
      { key: "email", label: "אימייל", placeholder: "name@company.co.il", ltr: true, optional: true },
    ],
  },
  {
    title: "ההרצאה",
    fields: [
      { key: "topic", label: "נושא ההרצאה", placeholder: "על מה תהיה ההרצאה" },
      { key: "format", label: "אופן ההרצאה", type: "choice" },
      { key: "date", label: "תאריך", type: "date" },
      { key: "time", label: "שעה", type: "time" },
      { key: "location", label: "מיקום", placeholder: "עיר, רחוב ומספר" },
      { key: "participants", label: "משתתפים", placeholder: "לדוגמה: 80" },
      { key: "audience", label: "קהל יעד", placeholder: "מי הקהל ומה חשוב לדעת עליו", type: "textarea" },
    ],
  },
  {
    title: "העסקה",
    fields: [{ key: "fee", label: "מחיר ללקוח", type: "number", placeholder: "₪", ltr: true }],
  },
];

export const FIELDS = GROUPS.flatMap((g) => g.fields);

// השלב שאליו הפנייה חוזרת כשמסירים V מפרט: פרטי הלקוח → פנייה חדשה; פרטי ההרצאה והעסקה → בירור ומחיר.
const STAGE_BY_GROUP = { "הלקוח": 1, "ההרצאה": 2, "העסקה": 2 };
export const stageOfField = (key) => STAGE_BY_GROUP[GROUPS.find((g) => g.fields.some((f) => f.key === key))?.title] || 2;
export const FIELD_KEYS = FIELDS.map((f) => f.key);
export const fieldByKey = (key) => FIELDS.find((f) => f.key === key);

export const EMPTY_INQUIRY = {
  orgName: "", contactName: "", phone: "", email: "", topic: "", format: "", date: "", time: "",
  location: "", participants: "", audience: "", fee: "", clientNotes: "", notes: "",
};

const str = (v) => (v == null ? "" : String(v));
export const isFilled = (form, key) => str(form[key]).trim() !== "";

// כל פרטי ההזמנה — מיקום לא נדרש בהרצאה וירטואלית, אימייל אינו חובה.
export function requiredKeys(form) {
  return FIELDS.filter((f) => !f.optional && !(f.key === "location" && form.format === "virtual")).map((f) => f.key);
}

// סימוני V תקפים בלבד — רק לפרט שיש לו ערך.
export const validConfirmed = (form, confirmed = []) => confirmed.filter((k) => FIELD_KEYS.includes(k) && isFilled(form, k));

export function missingOf(form, confirmed = []) {
  const ok = new Set(validConfirmed(form, confirmed));
  return requiredKeys(form).filter((k) => !ok.has(k)).map(fieldByKey);
}

export function formFromView(o) {
  return {
    orgName: str(o.org),
    contactName: str(o.contact),
    phone: str(o.contactPhone),
    email: str(o.contactEmail),
    topic: str(o.requestedTopic),
    format: str(o.format),
    date: str(o.date),
    time: str(o.time),
    location: str(o.location),
    participants: o.participants != null ? String(o.participants) : str(o.attendeesText),
    audience: str(o.audience),
    fee: o.fee != null ? String(o.fee) : "",
    clientNotes: str(o.clientNotes),
    notes: str(o.callNotes),
  };
}

export function formFromRecord(opp, account, contact) {
  return {
    orgName: str(account?.account_name),
    contactName: str(contact?.full_name),
    phone: str(contact?.phone),
    email: str(contact?.email),
    topic: str(opp.requested_topic),
    format: str(opp.lecture_format),
    date: str(opp.requested_date),
    time: str(opp.requested_time),
    location: str(opp.requested_location),
    participants: opp.estimated_attendees != null ? String(opp.estimated_attendees) : str(opp.attendees_text),
    audience: str(opp.audience_description),
    fee: opp.quoted_amount != null ? String(opp.quoted_amount) : "",
    clientNotes: str(opp.client_notes),
    notes: str(opp.internal_notes),
  };
}

const orNull = (v) => str(v).trim() || null;

// שדות ההזדמנות מתוך הטופס (בלי לקוח ואיש קשר — הם ברשומות משלהם).
export function opportunityPatchOf(form, confirmed = []) {
  const p = str(form.participants).trim();
  const numeric = /^\d+$/.test(p);
  const fee = str(form.fee).trim() ? Number(form.fee) : null;
  return {
    opportunity_title: str(form.topic).trim() || str(form.orgName).trim() || "פנייה",
    requested_topic: orNull(form.topic),
    lecture_format: orNull(form.format),
    requested_date: orNull(form.date),
    requested_time: orNull(form.time),
    requested_location: orNull(form.location),
    estimated_attendees: numeric ? Number(p) : null,
    attendees_text: numeric ? null : p || null,
    audience_description: orNull(form.audience),
    quoted_amount: fee,
    currency: fee != null ? "ILS" : null,
    client_notes: orNull(form.clientNotes),
    internal_notes: orNull(form.notes),
    confirmed_fields: validConfirmed(form, confirmed),
  };
}

// שגיאות שמירה לפי שדה ברשומה ← שדה בעמוד.
const ERROR_FIELDS = {
  account_name: "orgName", full_name: "contactName", phone: "phone", email: "email",
  opportunity_title: "topic", requested_topic: "topic", lecture_format: "format", requested_date: "date",
  requested_time: "time", requested_location: "location", estimated_attendees: "participants",
  attendees_text: "participants", audience_description: "audience", quoted_amount: "fee",
  client_notes: "clientNotes", internal_notes: "notes",
};
export function inquiryErrorsOf(errors = {}) {
  const out = {};
  Object.entries(errors).forEach(([f, msg]) => { out[ERROR_FIELDS[f] || "_form"] = out[ERROR_FIELDS[f] || "_form"] || msg; });
  return out;
}

// הצעד הבא לפי השלב — רק פעולה אחת מודגשת.
export function nextStepOf({ isNew, stageNum, complete, sentCount, selectedCount, missingLabels = [] }) {
  if (isNew) return { key: "create", title: "פתיחת הפנייה", desc: "שומרים את מה שידוע עכשיו. אפשר להשלים ולאשר פרטים בהמשך.", label: "פתיחת הפנייה" };
  if (stageNum === 1) return { key: "call_done", title: "שיחה עם הלקוח", desc: "אחרי השיחה מסמנים שהתקיימה. המערכת תעביר לבירור ומחיר, או הלאה אם הכל סוכם.", label: "השיחה התקיימה" };
  if (stageNum === 2) {
    // חסר אישור V: «המשך» שומר ומראה בדיוק מה חסר. בקשות שכבר נשלחו נשארות פעילות.
    if (!complete && !selectedCount) return {
      key: "continue",
      title: sentCount ? "נשאר לאשר פרטים" : "השלמת פרטי ההזמנה",
      desc: `כדי להמשיך לשלב הבא יש לאשר (V): ${missingLabels.join(", ")}.${sentCount ? " הבקשות שנשלחו למרצים נשארות פעילות." : ""}`,
      label: "המשך",
    };
    if (sentCount) return { key: "advance", title: "הכל סוכם", desc: "כל הפרטים אושרו ובקשות הזמינות כבר נשלחו.", label: "העברה לממתינה לתשובות" };
    return {
      key: "send",
      title: "פנייה למרצים",
      desc: selectedCount ? `נבחרו ${selectedCount} מרצים. הבקשות יישלחו באפליקציה והפנייה תעבור להמתנה לתשובות.` : "בוחרים מרצים מההמלצות או מהמאגר ושולחים בקשת זמינות.",
      label: selectedCount ? `שליחת בקשות זמינות (${selectedCount})` : "בחירת מרצים",
    };
  }
  return { key: "open_file", title: "ממתינה לתשובות מרצים", desc: "המשך הטיפול — מעקב תשובות ושיבוץ — בתיק הפנייה.", label: "מעבר לתיק הפנייה" };
}