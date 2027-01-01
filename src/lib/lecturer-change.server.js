// רישום שינויים שמרצה עשה בעצמו בפרופיל — השינוי כבר בתוקף; כאן רק נרשם מה השתנה, כדי שהצוות יקבל התראה (badge).
// אין שום אישור: הצוות רק רואה את השינוי, ואם צריך — מתקן מהצד שלו בעריכה הרגילה.
//
// איך זה עובד (חשוב למי שמשנה את הקוד):
// - נקרא אחרי כל שמירה מוצלחת של המרצה: upsertMyLecturer ב-src/lib/server-fns.js (פרטים אישיים, מקצועיים, תשלום, תמונה)
//   ו-setMyValues ב-src/lib/lecturer-change-fns.js (ערכים). שינויים של מנהל ושל הסנכרון ממאנדי לא עוברים כאן.
// - טבלת LecturerChange: לכל מרצה רשומה פתוחה אחת (seen_at ריק). שינויים נוספים מצטברים לתוכה עד שמנהל צופה —
//   כך מרצה שמשנה שם, יוצא, חוזר ומשנה טלפון מופיע לצוות כשינוי אחד (שם + טלפון), לא רק השינוי האחרון.
//   כשמנהל נכנס לעמוד המרצה היא מסומנת כנצפתה (seen_at) וההתראה יורדת; השינוי הבא פותח רשומה חדשה.
// - previous_values (JSON) שומר את הערך שהיה *לפני השינוי הראשון*. הערך החדש נקרא תמיד מהרשומה עצמה.
// - שדה שהמרצה החזיר לערך המקורי יורד מהרשימה; אם לא נשאר אף שדה — הרשומה נמחקת וההתראה נעלמת (אין מה לבדוק).
// - פרטי תשלום: נשמרים שמות השדות בלבד, בלי ערכים — ולכן החזרה לערך המקורי בשדות האלה לא מזוהה (נשאר בהתראה).
// - כשל ברישום לא מבטל את שמירת המרצה (השמירה כבר הצליחה) — רק נכתב ללוג.
// - חשוב: "לא נצפה" מזוהה בקוד (!seen_at), לא בשאילתה. שדה ריק נשמר במסד כ-null, ולכן { seen_at: { $exists: false } }
//   לא מוצא אותו — כך נוצרו בעבר כמה רשומות פתוחות למרצה אחד. אם יש כמה כאלה, הן מאוחדות (כאן ובתצוגה לצוות).
// - הטבלה LecturerRequest (מנגנון "הצעה ואישור" הקודם) כבר לא בשימוש בקוד; אפשר למחוק אותה דרך ה-builder.
import { saveRecord, deleteRecord } from "@/lib/schema/writer.server";
import { displayValue } from "@/lib/custom-fields";
import { PAYMENT_FIELDS, TRACKED_FIELDS, customFieldId, orderFields } from "@/lib/lecturer-change-fields";

const rows = (res) => (Array.isArray(res) ? res : res?.items || []);

// השוואה סלחנית: ריק/null/undefined שווים, ורשימות מושוות כקבוצה (בלי תלות בסדר).
const norm = (v) => (Array.isArray(v) ? [...v].map(String).sort() : v == null ? "" : String(v).trim());
export const sameValue = (a, b) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));

const parse = (json) => {
  try {
    return json ? JSON.parse(json) : {};
  } catch {
    return {};
  }
};

// רשומות השינוי של מרצה, מהחדשה לישנה. 50 מספיקות: הרשומות הפתוחות הן תמיד החדשות ביותר.
export const lecturerChanges = async (service, lecturerId) =>
  rows(await service.entities.LecturerChange.filter({ lecturer_id: lecturerId }, { sort: "-created_date", limit: 50 }));

export const isUnseen = (row) => !row.seen_at;

// איחוד כמה רשומות לשינוי אחד: כל השדות, והערך הקודם מהרשומה הישנה ביותר (= הערך המקורי).
export function mergeChanges(records) {
  const oldestFirst = [...records].sort((a, b) => String(a.created_date).localeCompare(String(b.created_date)));
  const fields = new Set();
  const previous = {};
  for (const row of oldestFirst) {
    const prev = parse(row.previous_values);
    for (const f of row.changed_fields || []) {
      if (fields.has(f)) continue;
      fields.add(f);
      if (f in prev) previous[f] = prev[f];
    }
  }
  const last = oldestFirst.map((r) => r.last_changed_at || r.created_date).filter(Boolean).sort().pop() || null;
  return { fields, previous, last_changed_at: last };
}

// before / after: הערכים לפני ואחרי השמירה, רק של השדות שנשלחו בשמירה הזו.
export async function recordLecturerChange({ service, lecturerId, before, after, actor }) {
  try {
    const changedNow = Object.keys(after).filter((f) => (TRACKED_FIELDS.includes(f) || customFieldId(f)) && !sameValue(before[f], after[f]));
    if (!changedNow.length) return; // השמירה לא שינתה כלום — אין מה לרשום

    // הרשומות הפתוחות (בדרך כלל אחת). אם יש כמה — מאחדים לישנה ביותר ומוחקים את השאר.
    const open = (await lecturerChanges(service, lecturerId)).filter(isUnseen);
    const { fields, previous } = mergeChanges(open);
    const keep = open.length ? open.reduce((a, b) => (String(a.created_date) <= String(b.created_date) ? a : b)) : null;

    for (const f of changedNow) {
      if (fields.has(f)) continue; // כבר ברשימה — שומרים את הערך המקורי מהשינוי הראשון
      fields.add(f);
      if (!PAYMENT_FIELDS.includes(f)) previous[f] = before[f] ?? null;
    }
    // שדה שחזר לערך המקורי — כבר אין מה לבדוק בו.
    for (const f of changedNow) {
      if (f in previous && sameValue(previous[f], after[f])) {
        fields.delete(f);
        delete previous[f];
      }
    }

    for (const extra of open) if (extra !== keep) await deleteRecord({ service, entity: "LecturerChange", id: extra.id });
    if (!fields.size) {
      if (keep) await deleteRecord({ service, entity: "LecturerChange", id: keep.id });
      return;
    }
    const data = {
      changed_fields: orderFields(fields),
      previous_values: JSON.stringify(previous),
      last_changed_at: new Date().toISOString(),
    };
    const res = keep
      ? await saveRecord({ service, entity: "LecturerChange", id: keep.id, data, actor })
      : await saveRecord({ service, entity: "LecturerChange", data: { lecturer_id: lecturerId, ...data }, actor });
    if (!res.ok) console.error("LecturerChange save failed", res.errors);
  } catch (error) {
    console.error("LecturerChange record failed", error?.message);
  }
}

// ---- הצד של הצוות (נקרא מ-src/lib/lecturer-change-fns.js, אחרי בדיקת מנהל) ----

// אחרי שמנהל צפה בשינויים, התיבה בעמוד המרצה נשארת עוד 7 ימים — כדי שאפשר יהיה לחזור ולראות מה השתנה.
const RECENT_MS = 7 * 24 * 60 * 60 * 1000;

// מזהי המרצים שיש להם שינוי שעוד לא נצפה. אין כאלה → רשימה ריקה → אין badge.
// 500 הרשומות האחרונות: רשומה פתוחה היא תמיד החדשה ביותר של המרצה, ולכן נמצאת ביניהן.
export async function changedLecturerIds(service) {
  const all = rows(await service.entities.LecturerChange.filter({}, { sort: "-created_date", limit: 500 }));
  return [...new Set(all.filter((r) => isUnseen(r) && r.changed_fields?.length).map((r) => r.lecturer_id))];
}

// סך השינויים של מרצה, כשינוי אחד מאוחד (לא כל שמירה בנפרד): כל מה שעוד לא נצפה; ואם הכול נצפה — מה שנצפה
// בפעם האחרונה, אם זה היה ב-7 הימים האחרונים. לכל שדה — הערך המקורי (לפני השינוי הראשון) והערך הנוכחי.
// שדה שבסוף חזר לערכו המקורי לא מוצג. פרטי תשלום: רק שם השדה. ערכים: שמות (catalog = [{id, name}]).
// current: { lecturer, valueIds, catalog } — נטענים מבחוץ, כדי שהפונקציה תהיה פשוטה לבדיקה.
export async function loadChangeSummary(service, lecturerId, loadCurrent) {
  const all = await lecturerChanges(service, lecturerId);
  const unseen = all.filter(isUnseen);
  const lastSeen = all.find((r) => r.seen_at);
  const group = unseen.length
    ? unseen
    : lastSeen && Date.now() - Date.parse(lastSeen.seen_at) <= RECENT_MS
      ? all.filter((r) => r.seen_at === lastSeen.seen_at) // נצפו יחד — מוצגים יחד
      : [];
  const merged = mergeChanges(group);
  if (!merged.fields.size) return null;

  const fields = orderFields(merged.fields);
  const previous = merged.previous;
  const { lecturer, valueIds = [], catalog = [], custom } = await loadCurrent({ needValues: fields.includes("values"), needCustom: fields.some(customFieldId) });
  const names = (ids) => (ids || []).map((id) => catalog.find((v) => v.id === id)?.name).filter(Boolean);

  const items = fields
    .map((field) => {
      if (PAYMENT_FIELDS.includes(field)) return { field };
      const customId = customFieldId(field);
      if (customId) {
        const def = custom?.fields.find((f) => f.id === customId && !f.hidden);
        const value = custom?.values[customId] || "";
        if (!def || sameValue(previous[field], value)) return null; // השדה הוסתר, או שהערך חזר למקור
        return { field, label: def.label, from: displayValue(def, previous[field]), to: displayValue(def, value) };
      }
      const now = field === "values" ? valueIds : lecturer?.[field] ?? null;
      if (field in previous && sameValue(previous[field], now)) return null; // חזר לערכו המקורי
      return field === "values" ? { field, from: names(previous[field]), to: names(now) } : { field, from: previous[field] ?? null, to: now };
    })
    .filter(Boolean);

  // גם כשבסוף לא נשאר שינוי להציג (הכול חזר למקור) מחזירים את הסיכום — כדי שהכניסה לעמוד תסמן את הרשומות
  // כנצפו ותוריד את ההתראה. התצוגה לא מציגה תיבה כשאין פריטים.
  return { seen_at: unseen.length ? null : lastSeen.seen_at, last_changed_at: merged.last_changed_at, items };
}

// מנהל נכנס לעמוד המרצה: כל הרשומות הפתוחות מקבלות אותו זמן צפייה — כך הן מוצגות יחד גם אחר כך.
export async function markChangesSeen({ service, lecturerId, userId }) {
  const open = (await lecturerChanges(service, lecturerId)).filter(isUnseen);
  const actor = { userId, isAdmin: true };
  const seen = { seen_at: new Date().toISOString(), seen_by_id: userId };
  for (const row of open) {
    const res = await saveRecord({ service, entity: "LecturerChange", id: row.id, data: seen, actor });
    if (!res.ok) return res;
  }
  return { ok: true };
}
