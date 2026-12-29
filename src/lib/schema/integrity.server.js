// כללי שלמות — נבדקים בכל שמירה (גם בייבוא), על הרשומה המלאה אחרי השינוי.
import { SPECS, UNIQUE } from "@/lib/schema/specs";
import { ANSWERED, attendeesRangeFor } from "@/lib/schema/enums";
import { checkValue, isCurrency, isEmpty } from "@/lib/schema/fields";

const others = (rows, id) => rows.filter((r) => r.id !== id);
const norm = (v) => (isEmpty(v) ? null : v);

export async function checkIntegrity(entity, ctx) {
  const { rec, err, db, id } = ctx;
  const spec = SPECS[entity];

  // סוג, חובה, enum, שפות, סכומים, טלפון
  for (const [field, fs] of Object.entries(spec)) {
    const msg = checkValue(fs, rec[field]);
    if (msg) err(field, msg);
  }

  // קישורים: כל X_id שמולא מצביע על רשומה קיימת
  for (const [field, fs] of Object.entries(spec)) {
    if (!fs.ref || isEmpty(rec[field]) || ctx.errors[field]) continue;
    // קישור רך: רק כשבוחרים בו ערך חדש. הערך הקיים נשמר כמו שהוא — לא נמחק בשקט.
    if (fs.soft && ctx.changed && !ctx.changed(field)) continue;
    if (!(await db.get(fs.ref, rec[field]))) err(field, "הרשומה המקושרת לא קיימת");
  }

  // monday_item_id ייחודי כשיש ערך
  if (spec.monday_item_id && !isEmpty(rec.monday_item_id)) {
    const dup = others(await db.find(entity, { monday_item_id: rec.monday_item_id }, 2), id);
    if (dup.length) err("monday_item_id", "מזהה Monday כבר קיים ברשומה אחרת");
  }

  // צירופים ייחודיים
  for (const keys of UNIQUE[entity] || []) {
    if (keys.some((k) => isEmpty(rec[k]))) continue;
    const query = Object.fromEntries(keys.map((k) => [k, rec[k]]));
    if (others(await db.find(entity, query, 2), id).length) err(keys[keys.length - 1], "הצירוף הזה כבר קיים");
  }

  await RULES[entity]?.(ctx);
}

const RULES = {
  async Account({ rec, err, db, id }) {
    if (isEmpty(rec.registration_number)) return;
    if (isEmpty(rec.registration_number_type)) err("registration_number_type", "חובה לבחור סוג מספר רישום כשיש מספר");
    const same = (await db.find("Account", { registration_number: rec.registration_number }, 50)).filter(
      (r) =>
        r.id !== id &&
        norm(r.registration_number_type) === norm(rec.registration_number_type) &&
        norm(r.registration_country) === norm(rec.registration_country)
    );
    if (same.length) err("registration_number", "כבר קיים לקוח עם מספר הרישום הזה");
  },

  Contact({ rec, err }) {
    if (isEmpty(rec.email) && isEmpty(rec.phone)) {
      err("email", "יש למלא אימייל או טלפון (לפחות אחד)");
      err("phone", "יש למלא אימייל או טלפון (לפחות אחד)");
    }
  },

  Opportunity({ rec, err }) {
    const hasAmount = !isEmpty(rec.quoted_amount) || !isEmpty(rec.lecturer_fee);
    if (hasAmount && isEmpty(rec.currency)) err("currency", "חובה לבחור מטבע כשיש סכום");
    if (!isEmpty(rec.currency) && !isCurrency(rec.currency)) err("currency", "קוד מטבע לא תקין (ISO 4217, למשל ILS)");

    if (isEmpty(rec.assigned_lecturer_id)) {
      if (!isEmpty(rec.lecturer_fee)) err("lecturer_fee", "תשלום למרצה רק כשיש מרצה משובץ");
      if (!isEmpty(rec.lecturer_payment_status)) err("lecturer_payment_status", "סטטוס תשלום למרצה רק כשיש מרצה משובץ");
    }
    if (!isEmpty(rec.client_payment_status) && rec.sales_status !== "approved")
      err("client_payment_status", "סטטוס תשלום הלקוח רק בהזדמנות שאושרה");

    if (Number.isInteger(rec.estimated_attendees) && rec.estimated_attendees >= 0) {
      const expected = attendeesRangeFor(rec.estimated_attendees);
      if (rec.attendees_range !== expected) err("attendees_range", `הטווח חייב להתאים למספר המשתתפים (${expected})`);
    }

    if (rec.operational_status !== "completed") {
      if (!isEmpty(rec.actual_attendees)) err("actual_attendees", "משתתפים בפועל רק אחרי שההרצאה התקיימה");
    }
  },

  AvailabilityCheck({ rec, err }) {
    const draft = rec.delivery_status === "draft";
    if (draft && !isEmpty(rec.sent_at)) err("sent_at", "בטיוטה אין מועד שליחה");
    if (!draft && isEmpty(rec.sent_at)) err("sent_at", "חובה מועד שליחה כשהבקשה נשלחה");
    if (!draft && isEmpty(rec.delivery_channel)) err("delivery_channel", "חובה ערוץ שליחה כשהבקשה נשלחה");
    if (draft && ANSWERED.includes(rec.availability_request_status))
      err("availability_request_status", "אפשר לסמן תשובה רק אחרי שהבקשה נשלחה");

    if (!isEmpty(rec.responded_at)) {
      if (!ANSWERED.includes(rec.availability_request_status))
        err("responded_at", "מועד תשובה רק כשהמרצה ענה זמין או לא זמין");
      else if (!isEmpty(rec.sent_at) && Date.parse(rec.responded_at) < Date.parse(rec.sent_at))
        err("responded_at", "מועד התשובה לא יכול להיות לפני מועד השליחה");
    }
  },
};