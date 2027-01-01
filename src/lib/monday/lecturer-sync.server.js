// סנכרון דו־כיווני של מאגר המרצים עם בורד המרצים במאנדי. מאנדי הוא המקור של הרשימה (כל הארגון עובד שם):
// בשם, מייל, טלפון ושלב — הערך בבורד גובר; כל מרצה שנוסף במערכת נכתב גם לבורד. שאר פרטי המרצה נשארים במערכת בלבד.
// הקישור בין הרשומות הוא monday_item_id; אין כפילויות לפריט שכבר מקושר.
// כל הכתיבות במערכת עוברות ב-saveRecord במצב ייבוא, ולכן אינן מפעילות דחיפה חוזרת (אין לולאה).
import { stuckEntry } from "@/lib/monday/stuck";
import { saveRecord } from "@/lib/schema/writer.server";
import { isEmpty } from "@/lib/schema/fields";
import { LECTURERS_BOARD_ID } from "@/lib/monday/boards";
import { columnsFromLecturer, patchFromItem } from "@/lib/monday/lecturer-map";
import { listBoardItems, createBoardItem, updateBoardItem, getBoardItem } from "@/lib/monday/client.server";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const canon = (v) => JSON.stringify(v ?? null);
const failText = (errors) => Object.values(errors || {})[0] || "השמירה נכשלה";
const nameKey = (v) => String(v || "").replace(/\s+/g, " ").trim();
// פריט שנמחק מהבורד או מזהה שמגיע מבורד אחר — במקרה כזה נוצר פריט חדש במקומו.
const isMissingItem = (error) => /not found|does not exist|invalid item|item.*missing/i.test(error?.message || "");
const sameValue = (field, current, next) =>
  field === "email"
    ? String(current || "").trim().toLowerCase() === String(next || "").trim().toLowerCase()
    : canon(current) === canon(next);

// מרצה אחד → פריט בבורד. בלי מזהה Monday נוצר פריט חדש והמזהה נשמר ברשומה.
export async function pushLecturer(service, lecturerId) {
  const lecturer = await service.entities.Lecturer.get(lecturerId);
  if (!lecturer) return { ok: false, message: "המרצה לא נמצא" };
  const values = columnsFromLecturer(lecturer);
  if (lecturer.monday_item_id) {
    try {
      await updateBoardItem(LECTURERS_BOARD_ID, lecturer.monday_item_id, values, { createLabels: true });
      return { ok: true, action: "updated" };
    } catch (error) {
      if (!isMissingItem(error)) throw error;
    }
  }
  const itemId = await createBoardItem(LECTURERS_BOARD_ID, lecturer.full_name || "מרצה", values, { createLabels: true });
  if (String(lecturer.monday_item_id) === itemId) return { ok: true, action: "updated" };
  const res = await saveRecord({
    service,
    entity: "Lecturer",
    id: lecturer.id,
    mode: "import",
    data: { monday_item_id: itemId },
    actor: { system: true },
  });
  if (!res.ok) return { ok: false, message: failText(res.errors) };
  return { ok: true, action: "created", itemId };
}

// בורד → מערכת: פריטים חדשים נוצרים, פריטים מקושרים מתעדכנים רק בשדות שהשתנו.
// only: פריטים מסוימים (מ-webhook); בלי — כל הבורד.
async function pullLecturers(service, only = null) {
  const items = only || (await listBoardItems(LECTURERS_BOARD_ID));
  const lecturers = rowsOf(await service.entities.Lecturer.filter({}, { limit: 500 }));
  const byMondayId = new Map(lecturers.filter((l) => l.monday_item_id).map((l) => [String(l.monday_item_id), l]));
  const byEmail = new Map(lecturers.filter((l) => l.email).map((l) => [l.email.trim().toLowerCase(), l]));
  // שם זהה משמש לקישור רק כשהוא ייחודי — שם כפול אינו מזהה.
  const byName = new Map();
  for (const lecturer of lecturers) {
    const key = nameKey(lecturer.full_name);
    if (key) byName.set(key, byName.has(key) ? null : lecturer);
  }
  const stats = { created: 0, linked: 0, updated: 0, skipped: 0, failed: [] };

  for (const item of items) {
    const patch = patchFromItem(item);
    if (!patch.full_name) {
      stats.skipped += 1;
      continue;
    }
    const linked = byMondayId.get(String(item.id));
    // מרצה קיים עם אותו אימייל — מקשרים לפריט הקיים במקום ליצור רשומה כפולה.
    const existing = linked || (patch.email ? byEmail.get(patch.email.toLowerCase()) : null) || byName.get(nameKey(patch.full_name)) || null;
    try {
      if (!existing) {
        const res = await saveRecord({
          service,
          entity: "Lecturer",
          mode: "import",
          data: { ...patch, monday_item_id: String(item.id) },
        });
        if (!res.ok) stats.failed.push(stuckEntry({ board: "lecturers", item: { ...item, name: patch.full_name }, errors: res.errors }));
        else stats.created += 1;
        continue;
      }
      const changes = Object.fromEntries(
        Object.entries(patch).filter(([field, value]) => !isEmpty(value) && !sameValue(field, existing[field], value))
      );
      if (!linked) changes.monday_item_id = String(item.id);
      if (!Object.keys(changes).length) continue;
      const res = await saveRecord({ service, entity: "Lecturer", id: existing.id, mode: "import", data: changes });
      if (!res.ok) stats.failed.push(stuckEntry({ board: "lecturers", item: { ...item, name: patch.full_name }, record: existing, errors: res.errors }));
      else if (linked) stats.updated += 1;
      else stats.linked += 1;
    } catch (error) {
      stats.failed.push(stuckEntry({ board: "lecturers", item: { ...item, name: patch.full_name }, record: existing, message: error?.message || "הסנכרון נכשל" }));
    }
  }
  return stats;
}

// סנכרון מלא: קודם מושכים את השינויים מהבורד, אחר כך דוחפים מרצים שטרם קושרו לפריט.
// pushUnlinked: false — משיכה בלבד (הבדיקה התקופתית).
export async function syncLecturerPool(service, { pushUnlinked = true } = {}) {
  const pulled = await pullLecturers(service);
  const unlinked = pushUnlinked ? rowsOf(await service.entities.Lecturer.filter({}, { limit: 500 })).filter((l) => !l.monday_item_id) : [];
  const pushed = { created: 0, failed: [] };
  for (const lecturer of unlinked) {
    try {
      const res = await pushLecturer(service, lecturer.id);
      if (res.ok) pushed.created += 1;
      else pushed.failed.push({ name: lecturer.full_name, message: res.message });
    } catch (error) {
      pushed.failed.push({ name: lecturer.full_name, message: error?.message || "הדחיפה נכשלה" });
    }
  }
  return { pulled, pushed };
}

// אירוע webhook מבורד המרצים: הפריט נקרא מחדש מהבורד (לא סומכים על תוכן האירוע) ונמשך למאגר.
export async function handleLecturerEvent(service, event) {
  const itemId = String(event?.pulseId || event?.itemId || "");
  if (!itemId || String(event?.boardId || "") !== LECTURERS_BOARD_ID) return { status: "ignored" };
  const item = await getBoardItem(LECTURERS_BOARD_ID, itemId);
  if (!item) return { status: "ignored" };
  const stats = await pullLecturers(service, [item]);
  if (stats.failed.length) return { status: "failed", message: stats.failed[0].message };
  return { status: stats.created ? "created" : stats.linked ? "linked" : stats.updated ? "updated" : "unchanged" };
}
