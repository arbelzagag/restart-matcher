// ── הדחיפה: הערך שנכתב לעמודה ב-Monday, לפי סוג העמודה. טהור: לא קורא ולא כותב. ──
// הערך מחושב מהרשומה המלאה ב-Base44 (בשרת), ולא מהדוח: למשל פרטי בנק, שבדוח מופיעים רק כ"מולא".
// סוג שעוד לא נתמך לא נכתב, ומסומן (skip), כדי שלא ייכתב ערך בפורמט שגוי.
import { blank, toE164 } from "@/lib/monday/shadow/values";
import { resolveLabels } from "@/lib/monday/sync/labels";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// field: הגדרת השדה מה-spec. record: הרשומה המלאה. ctx: כמו בדוח (labels לפי עמודה).
// מחזיר { column, value } או { column, skip }.
export function fieldValue(field, record, ctx = {}) {
  const column = field.col;
  const raw = field.pushValue ? field.pushValue(record, ctx) : field.base44(record, ctx)?.value;
  if (blank(raw)) return { column, skip: "empty" };
  switch (field.type) {
    case "name":
    case "text": {
      const text = String(raw).trim();
      return text ? { column, value: text } : { column, skip: "empty" };
    }
    case "email": {
      const email = String(raw).trim();
      return EMAIL.test(email) ? { column, value: { email, text: email } } : { column, skip: "invalid_email" };
    }
    case "phone": {
      const phone = toE164(raw);
      return phone ? { column, value: { phone, countryShortName: "IL" } } : { column, skip: "invalid_phone" };
    }
    case "status": {
      // כלל 9: לפי שם התווית, ורק תווית פעילה. הסנכרון לא יוצר תוויות.
      const r = resolveLabels([raw], ctx.labels?.get(column));
      if (r.names.length) return { column, value: { label: r.names[0] } };
      return { column, skip: r.inactive.length ? "label_inactive" : "label_missing" };
    }
    default:
      return { column, skip: "unsupported" };
  }
}

// ערכי כל השדות שנבחרו לפריט אחד. name נפרד, כי ביצירת פריט הוא שם הפריט ולא עמודה.
export function itemValues(fields, record, ctx = {}) {
  const values = {};
  const skipped = [];
  let name = null;
  for (const f of fields) {
    const out = fieldValue(f, record, ctx);
    if (out.skip) skipped.push({ field: f.field, label: f.label, reason: out.skip });
    else if (f.type === "name") name = out.value;
    else values[out.column] = out.value;
  }
  return { name, values, skipped };
}
