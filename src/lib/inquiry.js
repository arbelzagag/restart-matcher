// עמוד פנייה: פרטי ההזמנה, מה אושר, מה חסר, ומיפוי לשמירה. משותף לדפדפן ולשרת.
import { emailError, dateError, timeError, normalizePhone } from "@/lib/schema/fields";
import { scheduleErrorsOf } from "@/lib/schedule-rules";
import { phoneError } from "@/lib/phone-countries";
import { attendeesRangeOfText, participantsTextOf } from "@/lib/schema/enums";
// מאושר = פרט מלא ותקין שנשמר בידי המנהל (הזנה, עדכון או שמירת הקבוצה). פרט מהטופס הציבורי אינו מאושר עד לשמירה כזו.
// ערך שנמחק מאבד את האישור.

export const FORMATS = [
  { value: "physical", label: "פיזי" },
  { value: "virtual", label: "וירטואלי" },
];
export const FORMAT_BY_LABEL = { "פיזי": "physical", "וירטואלי": "virtual" };

export const CUSTOMER_TYPES = [
  { value: "individual", label: "לקוח פרטי" },
  { value: "organization", label: "ארגון / חברה" },
];

// חמש קבוצות מידע — לקוח, תוכן, מועד ולוגיסטיקה, קהל, עסקה.
// אותם שדות בדיוק ובאותו מיפוי שמירה; רק החלוקה לקבוצות השתנתה.
export const GROUPS = [
  {
    title: "פרטי הלקוח",
    fields: [
      { key: "customerType", label: "סוג לקוח", type: "choice", options: CUSTOMER_TYPES },
      { key: "orgName", label: "ארגון", placeholder: "שם הארגון או החברה" },
      { key: "contactName", label: "איש קשר", placeholder: "שם מלא" },
      { key: "phone", label: "טלפון", placeholder: "050-1234567", ltr: true },
      { key: "email", label: "אימייל", placeholder: "name@company.co.il", ltr: true, optional: true },
    ],
  },
  {
    title: "תוכן ההרצאה",
    // נושא ההרצאה — רשות בכל מקום (טופס, פתיחה ידנית ושליחה למרצים). הערכים הם שמכוונים את ההתאמה.
    fields: [{ key: "topic", label: "נושא ההרצאה", placeholder: "על מה תהיה ההרצאה", optional: true }],
  },
  {
    title: "מועד ומיקום",
    fields: [
      { key: "date", label: "תאריך", type: "date" },
      { key: "time", label: "שעה", type: "time" },
      { key: "format", label: "אופן ההרצאה", type: "choice" },
      { key: "location", label: "מיקום", placeholder: "עיר, רחוב ומספר" },
    ],
  },
  {
    title: "קהל ומשתתפים",
    fields: [
      { key: "participants", label: "מספר משתתפים", placeholder: "לדוגמה: 80" },
      { key: "audience", label: "קהל יעד", placeholder: "מי הקהל ומה חשוב לדעת עליו", type: "textarea" },
    ],
  },
  {
    title: "פרטי העסקה",
    fields: [{ key: "fee", label: "מחיר ללקוח", type: "number", placeholder: "₪", ltr: true }],
  },
];

export const GROUP_TITLES = {
  client: "פרטי הלקוח",
  content: "תוכן ההרצאה",
  logistics: "מועד ומיקום",
  audience: "קהל ומשתתפים",
  deal: "פרטי העסקה",
};

export const groupOf = (title) => GROUPS.find((g) => g.title === title);

export const FIELDS = GROUPS.flatMap((g) => g.fields);

export const FIELD_KEYS = FIELDS.map((f) => f.key);
export const fieldByKey = (key) => FIELDS.find((f) => f.key === key);

export const EMPTY_INQUIRY = {
  customerType: "", orgName: "", contactName: "", phone: "", email: "", topic: "", format: "", date: "", time: "",
  location: "", participants: "", audience: "", fee: "", clientNotes: "", notes: "", valueIds: [], preferredIds: [],
};

const str = (v) => (v == null ? "" : String(v));
export const isFilled = (form, key) => str(form[key]).trim() !== "";
export const isIndividual = (form) => form.customerType === "individual";

// השדה שממנו הגיע הערך בטופס הציבורי (maps_to) ← הפרט בתיק.
export const KEY_BY_TARGET = {
  customer_type: "customerType", full_name: "contactName", email: "email", phone: "phone", org_name: "orgName",
  requested_topic: "topic", requested_date: "date", requested_time: "time", requested_location: "location",
  audience_description: "audience", lecture_format: "format", attendees_text: "participants",
};

// פתיחה ידנית — אותם שדות חובה כמו בטופס הלקוח: סוג לקוח, שם מלא, טלפון, אימייל, שם ארגון (בלקוח ארגוני),
// ערכים (1–3), אופן ההרצאה ומיקום (לא בהרצאה וירטואלית). נושא, מרצה, מועד, קהל ומשתתפים — רשות.
// נשמר בפנייה בפתיחתה (intake_required_fields), כך שפניות קיימות נשארות עם הדרישות שלהן.
export const PHONE_OR_EMAIL = "phoneOrEmail";
export const VALUES_KEY = "valueIds";
export const manualRequired = (form) => [
  "customerType", "contactName", "phone", "email", ...(isIndividual(form) ? [] : ["orgName"]),
  VALUES_KEY, "format", ...(form.format === "virtual" ? [] : ["location"]),
];
// ערכים: לפחות אחד — חובה בטופס הלקוח, בפתיחה ידנית ולפני שליחה למרצים.
export const VALUES_FIELD = { key: VALUES_KEY, label: "ערכים" };
export const hasValues = (form) => (form.valueIds || []).length > 0;

// שדות החובה במסלול הקליטה — לפנייה ישנה בלי רישום: לפי מקור הפנייה.
export function intakeRequiredOf(opp) {
  if (opp.intake_required_fields?.length) return opp.intake_required_fields;
  return opp.inquiry_source === "website"
    ? ["customerType", "contactName", "email", "phone", "orgName", "format", "location"]
    : ["customerType", "contactName", PHONE_OR_EMAIL, "orgName"];
}

// שדות שאינם בצ׳קליסט: סוג הלקוח תמיד, ושדות החובה של מסלול הקליטה.
export const excludedOf = (intakeRequired = []) =>
  [...new Set(["customerType", ...intakeRequired.flatMap((k) => (k === PHONE_OR_EMAIL ? ["phone", "email"] : [k]))])];

// נדרשים רק לפני השיבוץ הסופי — אינם חוסמים שליחת בקשות זמינות.
export const ASSIGN_ONLY_KEYS = ["participants", "audience"];
export const assignMissingOf = (form) => ASSIGN_ONLY_KEYS.filter((k) => !isFilled(form, k)).map(fieldByKey);

// הפרטים שנדרשים לפני שליחת בקשות זמינות — מיקום לא נדרש בהרצאה וירטואלית, שם ארגון לא בלקוח פרטי, אימייל אינו חובה.
// מועד ומחיר סגורים נדרשים לפני פנייה למרצים (החלטת Drop 1); ניר רשאי לחרוג מהם במפורש — ראו SEND_OVERRIDABLE_KEYS.
// מספר המשתתפים וקהל היעד יכולים להישאר פתוחים לאורך ההתאמה — הם נדרשים רק בשיבוץ הסופי.
export function requiredKeys(form, excluded = []) {
  return FIELDS.filter((f) => !f.optional && !ASSIGN_ONLY_KEYS.includes(f.key) && !excluded.includes(f.key) &&
    !(f.key === "location" && form.format === "virtual") && !(f.key === "orgName" && isIndividual(form)) &&
    // הרצאה ״ללא חיוב ללקוח״ או התנדבות — אין מחיר לדרוש.
    !(f.key === "fee" && form.noCharge)).map((f) => f.key);
}

// סימוני V תקפים בלבד — רק לפרט שיש לו ערך.
export const validConfirmed = (form, confirmed = []) => confirmed.filter((k) => FIELD_KEYS.includes(k) && isFilled(form, k));

// בקליטה: כל פרט מלא בצ׳קליסט מקבל V.
export const autoConfirmed = (form, excluded = []) => FIELDS.map((f) => f.key).filter((k) => !excluded.includes(k) && isFilled(form, k));

// form.valueIds חסר (רשומה בלי קישורי הערכים) — הערכים לא נבדקים כאן.
export function missingOf(form, confirmed = [], excluded = []) {
  const ok = new Set(validConfirmed(form, confirmed));
  const fields = requiredKeys(form, excluded).filter((k) => !ok.has(k)).map(fieldByKey);
  return Array.isArray(form.valueIds) && !hasValues(form) ? [...fields, VALUES_FIELD] : fields;
}

// שדות חובה של מסלול הקליטה שהתרוקנו בעריכה. טלפון ואימייל — מספיק אחד מהם.
export function intakeErrorsOf(form, intakeRequired = []) {
  const errors = {};
  const req = intakeRequired.filter((k) => !(k === "orgName" && isIndividual(form)));
  if (req.includes("customerType") && !isFilled(form, "customerType")) errors.customerType = "יש לבחור סוג לקוח";
  if (req.includes("contactName") && !isFilled(form, "contactName")) errors.contactName = "שם איש הקשר נדרש";
  if (req.includes("orgName") && !isFilled(form, "orgName")) errors.orgName = "שם הארגון נדרש";
  if (req.includes(PHONE_OR_EMAIL) && !isFilled(form, "phone") && !isFilled(form, "email")) errors.phone = "טלפון או אימייל נדרשים";
  if (req.includes("phone") && !isFilled(form, "phone")) errors.phone = "טלפון נדרש";
  if (req.includes("email") && !isFilled(form, "email")) errors.email = "אימייל נדרש";
  // נושא ההרצאה אינו חובה (גם בפניות ישנות שנשמרו כשהיה חובה). מיקום — לא בהרצאה וירטואלית.
  if (req.includes("format") && !isFilled(form, "format")) errors.format = "יש לבחור אופן הרצאה";
  if (req.includes("location") && form.format !== "virtual" && !isFilled(form, "location")) errors.location = "מיקום ההרצאה נדרש";
  if (req.includes(VALUES_KEY) && Array.isArray(form.valueIds) && !hasValues(form)) errors[VALUES_KEY] = "יש לבחור לפחות ערך אחד";
  return errors;
}

const FEE_RE = /^\d+(\.\d{1,2})?$/;

// פורמט בלבד — שדה ריק אינו נכשל. חובת המילוי נשארת ב-intakeErrorsOf.
// prev — המועד השמור: כשהמועד השתנה (או בפנייה חדשה) הוא חייב להיות היום ואילך, בין 08:00 ל-23:00.
export function formatErrorsOf(form, prev = null) {
  const errors = {};
  const emailMsg = emailError(str(form.email));
  if (emailMsg) errors.email = emailMsg;
  const phone = str(form.phone).trim();
  const phoneMsg = phone && phoneError(normalizePhone(phone));
  if (phoneMsg) errors.phone = phoneMsg;
  const dateMsg = dateError(str(form.date));
  if (dateMsg) errors.date = dateMsg;
  const timeMsg = timeError(str(form.time));
  if (timeMsg) errors.time = timeMsg;
  const schedule = scheduleErrorsOf({ date: dateMsg ? "" : str(form.date), time: timeMsg ? "" : str(form.time) }, prev);
  Object.assign(errors, schedule);
  const fee = str(form.fee).trim();
  if (fee && !FEE_RE.test(fee)) errors.fee = "יש להזין מחיר אי-שלילי, עד 2 ספרות אחרי הנקודה";
  return errors;
}

export function formFromView(o) {
  return {
    customerType: str(o.customerType),
    valueIds: o.valueIds || [],
    preferredIds: o.preferred || [],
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
    noCharge: o.noClientCharge === true || o.isVolunteer === true,
    clientNotes: str(o.clientNotes),
    notes: str(o.callNotes),
  };
}

export function formFromRecord(opp, account, contact) {
  return {
    customerType: str(account?.customer_type),
    orgName: str(account?.account_name),
    contactName: str(contact ? contact.full_name : opp.requester_name),
    phone: str(contact ? contact.phone : opp.requester_phone),
    email: str(contact ? contact.email : opp.requester_email),
    topic: str(opp.requested_topic),
    format: str(opp.lecture_format),
    date: str(opp.requested_date),
    time: str(opp.requested_time),
    location: str(opp.requested_location),
    participants: opp.estimated_attendees != null ? String(opp.estimated_attendees) : participantsTextOf(opp.attendees_text, opp.attendees_range),
    audience: str(opp.audience_description),
    fee: opp.quoted_amount != null ? String(opp.quoted_amount) : "",
    noCharge: opp.no_client_charge === true || opp.is_volunteer === true,
    clientNotes: str(opp.client_notes),
    notes: str(opp.internal_notes),
  };
}

const orNull = (v) => str(v).trim() || null;

// כשהמנהל שינה את מספר המשתתפים לטקסט של טווח ("50–99") — הטווח החדש. מספר: הטווח מחושב ממנו בשמירה.
// בלי שינוי, או טקסט אחר — null, והטווח שנשמר (למשל מ-Monday) לא נדרס.
export function participantsRangeOf(before, after) {
  const p = str(after).trim();
  if (p === str(before).trim() || /^\d+$/.test(p)) return null;
  return attendeesRangeOfText(p);
}

// שדות ההזדמנות מתוך הטופס (בלי לקוח ואיש קשר — הם ברשומות משלהם).
export function opportunityPatchOf(form, confirmed = []) {
  const p = str(form.participants).trim();
  const numeric = /^\d+$/.test(p);
  const feeRaw = str(form.fee).trim();
  const feeOk = FEE_RE.test(feeRaw);
  return {
    // שם הפנייה — תמיד שם הארגון (בלקוח פרטי: שם איש הקשר), לא נושא ההרצאה.
    opportunity_title: (isIndividual(form) ? "" : str(form.orgName).trim()) || str(form.contactName).trim() || "פנייה",
    requested_topic: orNull(form.topic),
    lecture_format: orNull(form.format),
    requested_date: orNull(form.date),
    requested_time: orNull(form.time),
    requested_location: orNull(form.location),
    estimated_attendees: numeric ? Number(p) : null,
    attendees_text: numeric ? null : p || null,
    audience_description: orNull(form.audience),
    ...(feeRaw && !feeOk ? {} : { quoted_amount: feeOk ? Number(feeRaw) : null, currency: feeOk ? "ILS" : null }),
    client_notes: orNull(form.clientNotes),
    internal_notes: orNull(form.notes),
    confirmed_fields: validConfirmed(form, confirmed),
    ...(Array.isArray(form.preferredIds) ? {
      preferred_lecturer_ids: form.preferredIds.filter((x) => !x.startsWith("__")),
      requested_lecturer_id: form.preferredIds.filter((x) => !x.startsWith("__"))[0] || null,
    } : {}),
  };
}

// תשובות הטופס הציבורי: "שאלה<TAB>תשובה" ← { question, answer }.
export const parseFormAnswers = (rows = []) => rows.map((r) => {
  const [question, ...rest] = String(r).split("\t");
  return { question, answer: rest.join("\t") };
});

// שגיאות שמירה לפי שדה ברשומה ← שדה בעמוד.
const ERROR_FIELDS = {
  account_name: "orgName", customer_type: "customerType", full_name: "contactName", phone: "phone", email: "email",
  opportunity_title: "orgName", requested_topic: "topic", lecture_format: "format", requested_date: "date",
  requested_time: "time", requested_location: "location", estimated_attendees: "participants",
  attendees_text: "participants", audience_description: "audience", quoted_amount: "fee",
  client_notes: "clientNotes", internal_notes: "notes",
};
export function inquiryErrorsOf(errors = {}) {
  const out = {};
  Object.entries(errors).forEach(([f, msg]) => {
    const k = ERROR_FIELDS[f] || (FIELD_KEYS.includes(f) ? f : "_form");
    out[k] = out[k] || msg;
  });
  return out;
}

// הצעד הבא לפי השלב — רק פעולה אחת מודגשת.
export function nextStepOf({ isNew, stageNum, complete, sentCount, selectedCount, missingLabels = [] }) {
  if (isNew) return { key: "create", title: "פתיחת הפנייה", desc: "שומרים את מה שידוע עכשיו, אפשר להשלים פרטים בהמשך", label: "פתיחת הפנייה" };
  if (stageNum === 1) return { key: "call_done", title: "שיחה עם הלקוח", desc: "אחרי השיחה מסמנים שהתקיימה, המערכת תעביר לבירור וסגירת פרטים, או הלאה אם הכל סוכם", label: "השיחה התקיימה" };
  if (stageNum === 2) {
    // פרטים פתוחים: «מעבר לפרטים הפתוחים» שומר ומראה בדיוק מה חסר. בקשות שכבר נשלחו נשארות פעילות.
    if (!complete) return {
      key: "continue",
      title: sentCount ? "נשארו פרטים להשלמה" : "השלמת פרטי ההזמנה",
      desc: `נדרש להשלמה: ${missingLabels.join(", ")}.${sentCount ? " הבקשות שנשלחו למרצים נשארות פעילות" : ""}`,
      label: "מעבר לפרטים הפתוחים",
    };
    if (sentCount) return { key: "advance", title: "הכל סוכם", desc: "פרטי ההזמנה הושלמו ובקשות הזמינות כבר נשלחו", label: "העברה לממתינה לתשובות" };
    return {
      key: "send",
      title: "פנייה למרצים",
      desc: selectedCount === 1 ? "נבחר מרצה אחד. הבקשה תישלח באפליקציה והפנייה תעבור להמתנה לתשובה" : selectedCount ? `נבחרו ${selectedCount} מרצים, הבקשות יישלחו באפליקציה והפנייה תעבור להמתנה לתשובות` : "בוחרים מרצים מההמלצות או מהמאגר ושולחים בקשת זמינות",
      label: selectedCount ? `שליחת בקשות זמינות (${selectedCount})` : "בחירת מרצים",
    };
  }
  return { key: "open_file", title: "ממתינה לתשובות מרצים", desc: "המשך הטיפול — מעקב תשובות ושיבוץ — בתיק הפנייה", label: "מעבר לתיק הפנייה" };
}