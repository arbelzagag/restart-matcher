// ── הדחיפה: הערך שנכתב לעמודה ב-Monday, לפי סוג העמודה. טהור: לא קורא ולא כותב. ──
// הערך מחושב מהרשומה המלאה ב-Base44 (בשרת), ולא מהדוח: למשל פרטי בנק, שבדוח מופיעים רק כ"מולא".
// סוג שעוד לא נתמך לא נכתב, ומסומן (skip), כדי שלא ייכתב ערך בפורמט שגוי.
// current: הערך שיש היום ב-Monday (מהדוח), למשל כדי לשמור תוויות נוספות בעמודת dropdown.
import { blank, toE164 } from "@/lib/monday/shadow/values";
import { resolveLabels } from "@/lib/monday/sync/labels";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// field: הגדרת השדה מה-spec. record: הרשומה המלאה. ctx: כמו בדוח (labels לפי עמודה).
// מחזיר { column, value } או { column, skip }.
export function fieldValue(field, record, ctx = {}, current = null) {
  const column = field.col;
  if (field.push === false) return { column, skip: "not_pushed" };
  const b = field.pushValue ? null : field.base44(record, ctx);
  // write: התווית שנכתבת כשהיא שונה מהמוצג (כמו בדוח).
  const raw = field.pushValue ? field.pushValue(record, ctx) : (b?.write ?? b?.value);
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
    case "dropdown": {
      // כל התוויות לפי שם, רק פעילות. אם אחת חסרה — השדה כולו לא נכתב, כדי לא לכתוב חלק מהרשימה.
      const r = resolveLabels([raw].flat(), ctx.labels?.get(column));
      if (r.missing.length) return { column, skip: "label_missing" };
      if (r.inactive.length) return { column, skip: "label_inactive" };
      const known = typeof field.known === "function" ? field.known(ctx) : null;
      const keep = known ? [current].flat().filter((x) => x && !known.has(x)) : [];
      return { column, value: { labels: [...new Set([...r.names, ...keep])] } };
    }
    case "location": {
      // Monday דורש קואורדינטות. כתובת בלי קואורדינטות לא נכתבת.
      // ריק הוא לא 0 (Number(null) === 0).
      const coord = (v) => (blank(v) ? NaN : Number(v));
      const lat = coord(raw?.lat);
      const lng = coord(raw?.lng);
      const address = String(raw?.address ?? "").trim();
      if (typeof raw !== "object" || raw === null || !Number.isFinite(lat) || !Number.isFinite(lng) || !address) return { column, skip: "no_coordinates" };
      return { column, value: { lat: String(lat), lng: String(lng), address } };
    }
    default:
      return { column, skip: "unsupported" };
  }
}

// ערכי כל השדות שנבחרו לפריט אחד. name נפרד, כי ביצירת פריט הוא שם הפריט ולא עמודה.
// current: הערך שיש היום ב-Monday, לפי שם השדה.
export function itemValues(fields, record, ctx = {}, current = {}) {
  const values = {};
  const skipped = [];
  let name = null;
  for (const f of fields) {
    const out = fieldValue(f, record, ctx, current[f.field] ?? null);
    if (out.skip) skipped.push({ field: f.field, label: f.label, reason: out.skip });
    else if (f.type === "name") name = out.value;
    else values[out.column] = out.value;
  }
  return { name, values, skipped };
}
