// רישום שינויים שמרצה עשה בעצמו בפרופיל — השינוי כבר בתוקף; כאן רק נרשם מה השתנה, כדי שהצוות יקבל התראה (badge).
// אין שום אישור: הצוות רק רואה את השינוי, ואם צריך — מתקן מהצד שלו בעריכה הרגילה.
//
// איך זה עובד (חשוב למי שמשנה את הקוד):
// - נקרא אחרי כל שמירה מוצלחת של המרצה: upsertMyLecturer ב-src/lib/server-fns.js (פרטים אישיים, מקצועיים, תשלום, תמונה)
//   ו-setMyValues ב-src/lib/lecturer-change-fns.js (ערכים). שינויים של מנהל ושל הסנכרון ממאנדי לא עוברים כאן.
// - טבלת LecturerChange: לכל מרצה רשומה פתוחה אחת (בלי seen_at). שינויים נוספים מצטברים לתוכה עד שמנהל צופה.
//   כשמנהל נכנס לעמוד המרצה היא מסומנת כנצפתה (seen_at) וההתראה יורדת; השינוי הבא פותח רשומה חדשה.
// - previous_values (JSON) שומר את הערך שהיה *לפני השינוי הראשון*. הערך החדש נקרא תמיד מהרשומה עצמה.
// - שדה שהמרצה החזיר לערך המקורי יורד מהרשימה; אם לא נשאר אף שדה — הרשומה נמחקת וההתראה נעלמת (אין מה לבדוק).
// - פרטי תשלום: נשמרים שמות השדות בלבד, בלי ערכים — ולכן החזרה לערך המקורי בשדות האלה לא מזוהה (נשאר בהתראה).
// - כשל ברישום לא מבטל את שמירת המרצה (השמירה כבר הצליחה) — רק נכתב ללוג.
// - הטבלה LecturerRequest (מנגנון "הצעה ואישור" הקודם) כבר לא בשימוש בקוד; אפשר למחוק אותה דרך ה-builder.
import { saveRecord, deleteRecord } from "@/lib/schema/writer.server";
import { PAYMENT_FIELDS, TRACKED_FIELDS } from "@/lib/lecturer-change-fields";

const rows = (res) => (Array.isArray(res) ? res : res?.items || []);

// השוואה סלחנית: ריק/null/undefined שווים, ורשימות מושוות כקבוצה (בלי תלות בסדר).
const norm = (v) => (Array.isArray(v) ? [...v].map(String).sort() : v == null ? "" : String(v).trim());
const same = (a, b) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));

const parse = (json) => {
  try {
    return json ? JSON.parse(json) : {};
  } catch {
    return {};
  }
};

// הרשומה הפתוחה (שעוד לא נצפתה) של המרצה, אם יש.
export const openLecturerChange = async (service, lecturerId) =>
  rows(await service.entities.LecturerChange.filter({ lecturer_id: lecturerId, seen_at: { $exists: false } }, { sort: "-created_date", limit: 1 }))[0] || null;

// before / after: הערכים לפני ואחרי השמירה, רק של השדות שנשלחו בשמירה הזו.
export async function recordLecturerChange({ service, lecturerId, before, after, actor }) {
  try {
    const changedNow = Object.keys(after).filter((f) => TRACKED_FIELDS.includes(f) && !same(before[f], after[f]));
    if (!changedNow.length) return; // השמירה לא שינתה כלום — אין מה לרשום

    const open = await openLecturerChange(service, lecturerId);
    const fields = new Set(open?.changed_fields || []);
    const previous = parse(open?.previous_values);

    for (const f of changedNow) {
      if (fields.has(f)) continue; // כבר ברשימה — שומרים את הערך המקורי מהשינוי הראשון
      fields.add(f);
      if (!PAYMENT_FIELDS.includes(f)) previous[f] = before[f] ?? null;
    }
    // שדה שחזר לערך המקורי — כבר אין מה לבדוק בו.
    for (const f of changedNow) {
      if (f in previous && same(previous[f], after[f])) {
        fields.delete(f);
        delete previous[f];
      }
    }

    if (!fields.size) {
      if (open) await deleteRecord({ service, entity: "LecturerChange", id: open.id });
      return;
    }
    const data = {
      changed_fields: TRACKED_FIELDS.filter((f) => fields.has(f)),
      previous_values: JSON.stringify(previous),
      last_changed_at: new Date().toISOString(),
    };
    const res = open
      ? await saveRecord({ service, entity: "LecturerChange", id: open.id, data, actor })
      : await saveRecord({ service, entity: "LecturerChange", data: { lecturer_id: lecturerId, ...data }, actor });
    if (!res.ok) console.error("LecturerChange save failed", res.errors);
  } catch (error) {
    console.error("LecturerChange record failed", error?.message);
  }
}

export const parsePreviousValues = parse;
