// ── הדחיפה: הערך שנכתב לעמודה ב-Monday, לפי סוג העמודה. טהור: לא קורא ולא כותב. ──
// הערך מחושב מהרשומה המלאה ב-Base44 (בשרת), ולא מהדוח: למשל פרטי בנק, שבדוח מופיעים רק כ"מולא".
// סוג שעוד לא נתמך לא נכתב, ומסומן (skip), כדי שלא ייכתב ערך בפורמט שגוי.
// current: הערך שיש היום ב-Monday (מהדוח), למשל כדי לשמור תוויות נוספות בעמודת dropdown.
import { blank, israelParts, nameKey, toE164 } from "@/lib/monday/shadow/values";
import { resolveLabels } from "@/lib/monday/sync/labels";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const STAMP = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/;

// מועד בשעון ישראל ("YYYY-MM-DD HH:MM") ← תאריך ושעה ב-UTC, כמו ש-Monday שומר. ההיסט (שעתיים או שלוש) נקבע לפי אותו יום.
// שעה שלא קיימת בשעון ישראל (המעבר לשעון קיץ) ← null.
export function israelToUtc(stamp) {
  const m = String(stamp ?? "").match(STAMP);
  if (!m) return null;
  const local = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  for (const hours of [3, 2]) {
    const d = new Date(local - hours * 3600e3);
    const back = israelParts(d.toISOString());
    if (back && `${back.date} ${back.time}` === stamp) return { date: d.toISOString().slice(0, 10), time: `${d.toISOString().slice(11, 16)}:00` };
  }
  return null;
}

// עמודת dropdown: התוויות שיש ב-Monday ואין להן ערך ב-Base44 (החלטה 15) — נשמרות בכל כתיבה, גם בריקון.
// current: רשימה, או הטקסט המוצג (כמה תוויות מופרדות בפסיקים).
export function extraLabels(field, ctx, current) {
  if (field.type !== "dropdown" || typeof field.known !== "function") return [];
  const known = field.known(ctx);
  const list = [current].flat().filter((x) => !blank(x)).flatMap((x) => (known.has(x) ? [x] : String(x).split(","))).map(nameKey);
  return [...new Set(list)].filter((x) => x && !known.has(x));
}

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
      return { column, value: { labels: [...new Set([...r.names, ...extraLabels(field, ctx, current)])] } };
    }
    case "link": {
      // כתובת בלי פרוטוקול (למשל example.co.il) נכתבת עם https://, כי Monday דורש כתובת מלאה.
      const text = String(raw).trim();
      if (!text || /\s/.test(text)) return { column, skip: "invalid_url" };
      const url = /^https?:\/\//i.test(text) ? text : `https://${text}`;
      return { column, value: { url, text } };
    }
    case "long_text": {
      const text = String(raw).trim();
      return text ? { column, value: { text } } : { column, skip: "empty" };
    }
    case "numbers": {
      const n = Number(raw);
      return Number.isFinite(n) ? { column, value: String(n) } : { column, skip: "invalid_number" };
    }
    case "rating": {
      const n = Number(raw);
      return Number.isInteger(n) && n >= 1 && n <= 5 ? { column, value: { rating: n } } : { column, skip: "invalid_number" };
    }
    case "date": {
      // תאריך בלבד נכתב כמו שהוא. תאריך עם שעה (שעון ישראל) נכתב ב-UTC.
      const text = String(raw).trim();
      if (DAY.test(text)) return { column, value: { date: text } };
      const utc = israelToUtc(text);
      return utc ? { column, value: utc } : { column, skip: "invalid_date" };
    }
    case "board_relation": {
      // הפריט המקושר נמצא לפי עמודת base44 בבורד השני (ctx.linkedItems), ולא לפי שם.
      const items = ctx.linkedItems?.[field.relationBoard];
      if (!items) return { column, skip: "relation_unread" };
      const hit = items.get(String(raw));
      if (hit === undefined) return { column, skip: "no_linked_item" };
      if (hit === null) return { column, skip: "ambiguous_linked_item" };
      return { column, value: { item_ids: [Number(hit)] } };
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
    // בעמודת קישור: גם הבורד והרשומה שאליהם מקשרים, כדי להסביר למה הקישור חסר (sync/unsent).
    const link = f.type === "board_relation" && f.relationBoard && f.pushValue ? { board: f.relationBoard, ref: String(f.pushValue(record, ctx) ?? "") } : {};
    if (out.skip) skipped.push({ field: f.field, label: f.label, reason: out.skip, ...link });
    else if (f.type === "name") name = out.value;
    else values[out.column] = out.value;
  }
  return { name, values, skipped };
}
