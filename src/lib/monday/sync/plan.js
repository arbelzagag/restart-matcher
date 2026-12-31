// ── חלק 4, סנכרון שוטף: מה עובר לאן, בזוגות המקושרים. טהור: לא קורא ולא כותב. ──
// מי קובע בכל עמודה — sync/columns (ברירת המחדל: Base44; רק עמודות שנפתחו בעמוד הניהול עוברות גם מ-Monday).
// לכל שדה ששונה בין הצדדים:
//   Base44 קובע (to_monday)  — הערך של Base44 נכתב ל-Monday, ועריכה ב-Monday מוחזרת. ריק ב-Base44:
//                               • עריכה חדשה ב-Monday (השתנה מאז הסנכרון האחרון) — נמחקת שם.
//                               • נמחק ב-Base44 (clearMonday, החלטה 21) — נמחק גם ב-Monday.
//                               • אין זיכרון לשדה — מידע שהיה ב-Monday לפני הסנכרון: לא נמחק, ומוחזק (משלימים ביישור, חלק 3).
//   עמודה פתוחה (both)       — לפי הזיכרון: השתנה רק ב-Monday ← נמשך ל-Base44; השתנה רק ב-Base44 ← נדחף ל-Monday;
//                               השתנה בשניהם, או אין זיכרון לשדה ושני הצדדים מלאים ← הצד שבכלל ההתנגשות מכריע (ברירת מחדל: Base44).
//                               זיכרון לא זמין (תקלה) ← רק ממלאים צד ריק, ושדה מלא ושונה מוחזק.
//                               התרוקן ב-Monday ← הערך של Base44 חוזר, או נמחק ב-Base44 כשהמתג "לאפשר גם מחיקה" דלוק (pullClear).
//   הגדרות העמודות לא נקראו (paused) — עמודה שאפשר לפתוח מוחזקת, ואף צד לא נדרס.
//   חריג: שדה Base44 קובע עם enforce (פרטי הבנק) — Monday תמיד כמו Base44: ערך שונה נדרס, וריק ב-Base44 נמחק
//   ב-Monday (גם אם נערך שם). בלי זיכרון: ההשוואה היא של התוכן בשני הצדדים (טביעות, בשרת בלבד).
// החלטה 4 (שלב 2, כלל 2): עריכה בעמודה פתוחה ש-Base44 לא מקבל (revert, מההגדרות) — הערך של Base44 נכתב חזרה ל-Monday
//   ונחשב "מסונכרן": ערך לא תקין ב-Monday, תווית בלי ערך ב-Base44, סוג ערך שלא נקרא, וערך שכללי Base44 דוחים.
//   רק כשיש ערך ב-Base44. בלעדיו — מוחזק כמו קודם.
// העברת קבוצה (groups, לבורד עם moveByStatus): פריט מקושר שהקבוצה שלו לא תואמת את הסטטוס עובר לקבוצה של הסטטוס.
//   נרשם כ"דחיפה" של השדה GROUP_FIELD. רק בין הקבוצות שבהגדרות; פריט בקבוצה אחרת לא זז.
// "סטטוס סנכרון" (status, שלב 2, כלל 6): "מסונכרן", או "שגיאת סנכרון" כששדה לא נכתב ל-Monday מסיבה שבהגדרות (errorReasons).
//   נרשם כ"דחיפה" של STATUS_FIELD, רק כשהעמודה נקראה בפריט, הערך בה שונה, והתווית פעילה. בכתיבה: ערך שלא נכתב (למשל
//   פריט מקושר שלא נמצא) הופך אותו ל"שגיאת סנכרון" (executeRows).
// הזיכרון: לכל זוג, טביעה של הערך בכל צד כשהיו זהים בסנכרון האחרון. טביעה בלבד, בלי הערכים.
import { pairStates, readItem } from "@/lib/monday/shadow/engine";
import { blank, nameKey } from "@/lib/monday/shadow/values";
import { signature } from "@/lib/monday/push/plan";
import { fieldValue } from "@/lib/monday/push/values";
import { enumKeyOf } from "@/lib/monday/pull/plan";
import { MONDAY_SYNC } from "@/lib/monday/sync/config";

// ערך ← צורה קבועה (רשימה ממוינת, מפתחות ממוינים), ואז טביעה של 6 תווים. ריק ← "".
const canon = (v) => {
  if (Array.isArray(v)) return v.map(canon).sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  if (v && typeof v === "object") return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])]));
  return v;
};
export const fingerprint = (v) => (blank(v) ? "" : signature([canon(v)]).slice(0, 6));

// הזיכרון כפי שנשמר: { v, k: [שדות], p: { itemId: [recordId, "mmmmmmbbbbbb..."] } }. לכל שדה 12 תווים; "-" = לא נשמר.
const SLOT = 12;
const EMPTY = "-".repeat(SLOT);
const pad = (s) => (s + "______").slice(0, 6);
export function decodeMemory(text) {
  let raw;
  try {
    raw = typeof text === "string" ? JSON.parse(text) : text;
  } catch {
    return new Map();
  }
  if (!raw || raw.v !== 1 || !Array.isArray(raw.k) || typeof raw.p !== "object") return new Map();
  const out = new Map();
  for (const [itemId, [recordId, packed]] of Object.entries(raw.p)) {
    const f = {};
    raw.k.forEach((field, i) => {
      const slot = String(packed || "").slice(i * SLOT, (i + 1) * SLOT);
      if (slot.length === SLOT && slot !== EMPTY) f[field] = [slot.slice(0, 6).replace(/_+$/, ""), slot.slice(6).replace(/_+$/, "")];
    });
    out.set(String(itemId), { r: String(recordId), f });
  }
  return out;
}
const packOf = (f, fields) => fields.map((k) => (f[k] ? pad(f[k][0]) + pad(f[k][1]) : EMPTY)).join("");
export function encodeMemory(memory, fields) {
  const p = {};
  for (const [itemId, { r, f }] of memory) p[itemId] = [r, packOf(f, fields)];
  return JSON.stringify({ v: 1, k: fields, p });
}

// הזיכרון נשמר בחלקים (שורה לכל חלק), כי לשדה טקסט ב-Base44 יש גודל מקסימלי. כל חלק הוא זיכרון v:1 בפני עצמו,
// עם run (מזהה השמירה), part (מספר החלק) ו-of (כמה חלקים בשמירה).
export function encodeMemoryParts(memory, fields, { maxChars, run }) {
  const head = (p, part, of) => JSON.stringify({ v: 1, k: fields, run, part, of, p });
  const base = head({}, 99999, 99999).length;
  const groups = [[]];
  let size = base;
  for (const [itemId, { r, f }] of memory) {
    const value = [r, packOf(f, fields)];
    const len = JSON.stringify(String(itemId)).length + JSON.stringify(value).length + 2; // "id":[...],
    if (groups.at(-1).length && size + len > maxChars) {
      groups.push([]);
      size = base;
    }
    groups.at(-1).push([String(itemId), value]);
    size += len;
  }
  return groups.map((g, i) => head(Object.fromEntries(g), i, groups.length));
}

// שורות הזיכרון של בורד ← זיכרון אחד. נבחרת שמירה (run) שכל חלקיה קיימים. שורה ישנה בלי run היא שמירה של חלק אחד.
// אין שמירה שלמה (שמירה שנקטעה באמצע, או שורה שלא נקראת) ← ok: false: לא מכריעים ולא דורסים, והשמירה הבאה מתקנת.
export function memoryFromRows(rows) {
  if (!rows.length) return { ok: true, memory: new Map(), syncedAt: null, parts: 0 };
  const runs = new Map();
  for (const row of rows) {
    let raw = null;
    try {
      raw = JSON.parse(row.state);
    } catch {
      raw = null;
    }
    if (!raw || raw.v !== 1 || !Array.isArray(raw.k) || typeof raw.p !== "object") continue;
    const single = raw.run == null;
    const run = single ? `row:${row.id}` : String(raw.run);
    const of = single ? 1 : Number(raw.of);
    const part = single ? 0 : Number(raw.part);
    const g = runs.get(run) || { of, parts: new Map(), syncedAt: "", bad: false };
    if (g.of !== of || !Number.isInteger(part) || part < 0 || part >= of || g.parts.has(part)) g.bad = true;
    else g.parts.set(part, row.state);
    if (String(row.synced_at || "") > g.syncedAt) g.syncedAt = String(row.synced_at || "");
    runs.set(run, g);
  }
  const complete = [...runs.values()].filter((g) => !g.bad && g.parts.size === g.of).sort((a, b) => (a.syncedAt < b.syncedAt ? 1 : -1));
  if (!complete.length) return { ok: false, error: "הזיכרון שמור חלקית (שמירה שלא הושלמה)" };
  if (complete.length > 1 && complete[0].syncedAt === complete[1].syncedAt) return { ok: false, error: "יותר משמירה שלמה אחת לבורד הזה" };
  const memory = new Map();
  for (const text of complete[0].parts.values()) for (const [k, v] of decodeMemory(text)) memory.set(k, v);
  return { ok: true, memory, syncedAt: complete[0].syncedAt || null, parts: complete[0].of };
}

// השדות שנשמרים בזיכרון: כל שדה שהסנכרון השוטף משווה. כך יודעים שערך ב-Monday הוא עריכה חדשה (ולא מידע ישן),
// ולעמודה שנפתחת לעריכה כבר יש נקודת מוצא. פרטי בנק וחשבונית (enforce) לא נשמרים: Base44 גובר בהם תמיד, בלי זיכרון.
// הזיכרון נשמר לפי שם שדה, ולכן שדה שנוסף כאן לא משבש זיכרון קיים — פשוט אין לו עדיין טביעה.
const UNTRACKED = new Set(["create_only", "undecided"]);
export const memoryFields = (spec) => spec.fields.filter((f) => !UNTRACKED.has(f.direction) && !f.enforce).map((f) => f.field);

// ערך ב-Monday שלא נקרא (טלפון לא תקין, תווית בלי ערך ב-Base44): הערך עצמו ריק, אבל בעמודה יש משהו.
const unreadable = (m) => !m.defaulted && blank(m.value) && Boolean(m.problems?.length) && !blank(m.shown);
// הטביעה של צד Monday. תווית ברירת מחדל (לא נבחרה) היא ריק. ערך שלא נקרא — לפי מה שמוצג, כדי לזהות שהוא נוסף.
const mondayPrint = (m) => (m.defaulted ? "" : unreadable(m) ? fingerprint(`!${m.shown}`) : fingerprint(m.value));
// סימן בזיכרון של זוג: ערכים שלא נקראו נשמרים בו לפי מה שמוצג. בזיכרון ישן יותר הם נשמרו כריק, ולכן אין לפיהם "חדש".
const SHOWN_MARK = "_shown";
// נערך ב-Monday מאז הסנכרון האחרון. בלי זיכרון לשדה — לא ידוע, ולכן נחשב מידע ישן.
const editedInMonday = (s, known) => {
  const snap = known?.[s.f.field];
  if (!snap || (unreadable(s.monday) && !known[SHOWN_MARK])) return false;
  return mondayPrint(s.monday) !== snap[0];
};
// ערך שלא נקרא, שנוסף ב-Monday בעמודה חסומה כש-Base44 ריק. ההשוואה רואה "ריק מול ריק", אבל זו עריכה, והיא מוחזרת.
const strayEdit = (s, known) => s.f.direction === "to_monday" && blank(s.base44.value) && unreadable(s.monday) && editedInMonday(s, known);

// העברת קבוצה נרשמת בתוכנית כדחיפה של השדה הזה (אין שדה כזה ב-spec).
export const GROUP_FIELD = "_group";
// "סטטוס סנכרון" נרשם בתוכנית כדחיפה של השדה הזה (אין שדה כזה ב-spec).
export const STATUS_FIELD = "_sync_status";

// פריט לא מקושר (שלב 2, החלטה 18): "סטטוס סנכרון" — "ממתין להשלמת פרטים" כשחסר פרט חובה (status.required, ושם הפריט),
// ואחרת "לא מקושר". רק פריט שעמודת base44 שלו ריקה: פריט שמתאים לרשומה רק לפי מפתח, העתק שנותק, או פריט חדש.
// פריט שעמודת base44 שלו מצביעה על רשומה שלא קיימת, או שמקושר יחד עם פריט אחר לאותה רשומה (התנגשות) — לא נוגעים.
export function unlinkedStatus({ spec, report, items, status, ctx = {} }) {
  if (!status) return [];
  const itemById = new Map((items || []).map((i) => [String(i.id), i]));
  const out = [];
  for (const r of report?.rows || []) {
    if (r.kind !== "monday_only" && !(r.kind === "pair" && r.match !== "link")) continue;
    const item = itemById.get(String(r.mondayItemId));
    const cell = item && (item.column_values || []).find((c) => c.id === status.column);
    if (!cell) continue;
    const m = readItem(spec, item, ctx);
    if (m.linkId) continue;
    const missing = [!String(m.name || "").trim() && "name", ...(status.required || []).filter((f) => blank(m.values[f]?.value))].filter(Boolean);
    const want = missing.length && status.active.has(status.labels.waiting) ? status.labels.waiting : status.labels.unlinked;
    const now = nameKey(cell.text) || null;
    if (now === want || !status.active.has(want)) continue;
    out.push({ itemId: String(r.mondayItemId), name: r.name, monday: now, status: want, missing });
  }
  return out;
}

// כפילות (שלב 2, החלטה 2): כמה פריטים מקושרים בעמודת base44 לאותה רשומה (למשל פריט ששוכפל ב-Monday).
// המקורי הוא הפריט שבזיכרון הסנכרון של הרשומה; כל השאר — העתקים, שמתנתקים. בלי מקורי אחד ודאי — לא נוגעים (התנגשות).
export function copiesOf(report, memory) {
  const byRecord = new Map();
  for (const r of report?.rows || []) {
    if (r.kind !== "conflict" || r.match !== "link" || !r.base44Id) continue;
    byRecord.set(r.base44Id, [...(byRecord.get(r.base44Id) || []), String(r.mondayItemId)]);
  }
  const out = [];
  for (const [recordId, items] of byRecord) {
    const original = items.filter((id) => memory?.get(id)?.r === recordId);
    if (original.length !== 1) continue;
    for (const id of items) if (id !== original[0]) out.push({ itemId: id, recordId, original: original[0] });
  }
  return out;
}

// מה כתוב עכשיו ב"סטטוס סנכרון" של הפריט, ותווית השגיאה (null כשהיא לא פעילה). אין עמודה כזו בפריט ← null.
function statusNow(status, item) {
  const cell = (item.column_values || []).find((c) => c.id === status.column);
  return cell ? { monday: nameKey(cell.text) || null, errorLabel: status.active.has(status.labels.error) ? status.labels.error : null } : null;
}

// "סטטוס סנכרון" של זוג מקושר, או null כשאין מה לכתוב. status: { column, label, labels, active (Set), errorReasons (Set) }.
// errors: סיבות שבגללן שדה לא ייכתב ל-Monday (מוחזק, או ייפסל בכתיבה).
function statusPush(status, item, errors) {
  const cell = statusNow(status, item);
  if (!cell) return null;
  const { monday: now, errorLabel } = cell;
  const want = errors.some((r) => status.errorReasons.has(r)) ? status.labels.error : status.labels.synced;
  if (now === want || !status.active.has(want)) return null;
  return { field: STATUS_FIELD, label: status.label, monday: now, base44: want, status: want, synced: status.labels.synced, errorLabel };
}
const firstLabel = (v) => {
  const x = Array.isArray(v) ? v[0] : v;
  return blank(x) ? null : String(x);
};
// הקבוצה שהפריט צריך לעבור אליה, או null. התווית: זו שנדחפת עכשיו (אם סטטוס נדחף), אחרת מה שיש ב-Monday.
function groupMove(groups, item, list, push, titleOf) {
  const from = item?.group?.id != null ? String(item.group.id) : null;
  if (!from || !groups.allowed.has(from)) return null;
  const s = list.find((x) => x.f.col === groups.column);
  if (!s) return null;
  const byPush = push.some((p) => p.field === s.f.field);
  const label = firstLabel(byPush ? s.base44.value : s.monday.value);
  if (!label) return null;
  const to = groups.of(label);
  if (!to || to === from || !groups.allowed.has(to)) return null;
  return { field: GROUP_FIELD, label: "קבוצה", monday: item.group.title || from, base44: titleOf.get(to) || to, group: to, statusField: byPush ? s.f.field : null };
}

// ערך מ-Monday ← ערך לשדה ב-Base44, לפי הגדרת המשיכה (sync/config).
export function syncPullValue(def, value) {
  if (blank(value)) return { skip: "empty" };
  // כמה תוויות: רק אלה שיש להן ערך ב-Base44. לא נשארה אף אחת — כמו ריק.
  if (def.many) {
    const keys = [value].flat().map((x) => enumKeyOf(def.enumName, String(x).trim())).filter(Boolean);
    return keys.length ? { value: [...new Set(keys)] } : { skip: "empty" };
  }
  // תווית: labels (תווית ← ערך, גם true/false) או enumName (תווית ← מפתח ברשימה של Base44). רק התאמה אחת בדיוק.
  if (def.labels || def.enumName) {
    const list = Array.isArray(value) ? value : [value];
    if (list.length !== 1) return { skip: "label_unknown" };
    const label = String(list[0]).trim();
    if (def.labels) return Object.hasOwn(def.labels, label) ? { value: def.labels[label] } : { skip: "label_unknown" };
    const key = enumKeyOf(def.enumName, label);
    return key ? { value: key } : { skip: "label_unknown" };
  }
  // תאריך ושעה בשעון ישראל ("YYYY-MM-DD" או "YYYY-MM-DD HH:MM") ← שדה תאריך ושדה שעה. בלי שעה ב-Monday — השעה מתרוקנת.
  if (def.split === "date_time") {
    const v = String(value);
    if (!/^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/.test(v)) return { skip: "unsupported" };
    return { value: v, data: { [def.field]: v.slice(0, 10), [def.timeField]: v.length > 10 ? v.slice(11, 16) : null } };
  }
  if (Array.isArray(value) || (typeof value === "object" && value !== null)) return { skip: "unsupported" };
  return { value: typeof value === "string" ? value.trim() : value };
}

const hasCoords = (r) => [r?.requested_location_lat, r?.requested_location_lng].every((v) => !blank(v) && Number.isFinite(Number(v)));

// לאן נכתב ערך שנמשך: הרשומה עצמה, איש הקשר שלה (to: "contact") או הלקוח שלה (to: "account").
// בלי איש קשר: orRecord — השדה ברשומה עצמה (למשל שם הפונה בפנייה בלי איש קשר). אחרת — מוחזק.
function destOf(def, target, record, recordId, ctx) {
  if (def.to === "contact" || def.to === "account") {
    const isContact = def.to === "contact";
    const id = record[isContact ? target.contactKey : target.accountKey];
    if (blank(id)) return def.orRecord ? { entity: target.entity, id: recordId, field: def.orRecord } : { reason: isContact ? "no_contact" : "no_account" };
    const known = isContact ? ctx.contacts : ctx.accounts;
    if (known && !known.get(String(id))) return { reason: isContact ? "contact_missing" : "account_missing" };
    return { entity: isContact ? "Contact" : "Account", id: String(id), field: def.field };
  }
  return { entity: target.entity, id: recordId, field: def.field };
}

// ערך ב-Base44 שאי אפשר לכתוב ל-Monday (טלפון, מייל, מספר או תאריך לא תקינים). שדות קשר ושדות שנבנים מהרשומה המלאה נבדקים רק בכתיבה.
function invalidForMonday(f, record, ctx) {
  if (f.pushValue || f.type === "board_relation") return false;
  const out = fieldValue(f, record, ctx);
  return Boolean(out.skip?.startsWith("invalid_"));
}

const shownOf = (side) => side.shown ?? (blank(side.value) ? null : String(side.value));

// התוכנית. report: דוח הצל (לזוגות המקושרים); items/records: המקור שהדוח נבנה ממנו; memory: Map מ-decodeMemory, או null אם אין זיכרון זמין.
// conflict: מי מכריע בהתנגשות — "base44" (ברירת המחדל) או "monday". מההגדרות (sync/config).
// groups: העברת קבוצות לפי סטטוס (groupMoves ב-push/config), או null.
// revert: הסיבות שבהן עריכה ב-Monday מוחזרת לערך של Base44 (החלטה 4). מההגדרות (sync/config).
// status: עמודת "סטטוס סנכרון" (statusPush), או null.
// fill: השלמה חד-פעמית בקישור פריט לרשומה שנפתחה ממנו — שדה ריק ב-Base44 מקבל את הערך של Monday, גם בעמודה חסומה.
export function syncPlan({ fill = false, spec, target, report, items, records, ctx = {}, memory, conflict = target.conflict || "base44", groups = null, revert = new Set(target.revert || MONDAY_SYNC.revert || []), status = null }) {
  const itemById = new Map((items || []).map((i) => [String(i.id), i]));
  const titleOf = new Map((items || []).filter((i) => i.group?.id != null).map((i) => [String(i.group.id), i.group.title || String(i.group.id)]));
  const recById = new Map((records || []).map((r) => [String(r.id), r]));
  const rows = [];
  const states = new Map();
  let notLinked = 0;
  for (const r of report.rows || []) {
    if (r.kind !== "pair") continue;
    if (r.match !== "link") {
      notLinked += 1;
      continue;
    }
    const item = itemById.get(r.mondayItemId);
    const record = recById.get(r.base44Id);
    if (!item || !record) continue;
    const list = pairStates({ spec, item, record, ctx });
    states.set(r.mondayItemId, { recordId: r.base44Id, list });
    const mem = memory?.get(r.mondayItemId);
    const known = mem && mem.r === r.base44Id ? mem.f : null;
    const push = [];
    const pull = [];
    const hold = [];
    // סיבות שבגללן ערך לא ייכתב ל-Monday בכתיבה עצמה (למשל תווית שלא קיימת ב-Monday), ל"סטטוס סנכרון".
    const writeErrors = [];
    for (const s of list) {
      if (s.same && !strayEdit(s, known)) continue;
      const f = s.f;
      const mBlank = blank(s.monday.value) || Boolean(s.monday.defaulted);
      const bBlank = blank(s.base44.value);
      const out = { field: f.field, label: f.label, monday: shownOf(s.monday), base44: shownOf(s.base44) };
      // enforce (פרטי בנק): התוכן לא מוצג, ולכן כשמולא בשני הצדדים מסמנים שהטקסט ב-Monday שונה (אחרת "מולא ← מולא").
      if (f.enforce && out.monday && out.monday === out.base44) out.monday = `${out.monday} (טקסט שונה)`;
      // extra: { conflict } כשהערך עובר בגלל כלל ההתנגשות (והערך בצד השני נדרס).
      const toMonday = (extra = {}) => {
        if (f.push === false) hold.push({ ...out, reason: "not_pushed" });
        else if (invalidForMonday(f, record, ctx)) hold.push({ ...out, reason: "base44_invalid" });
        else {
          push.push({ ...out, ...extra });
          if (status && !extra.clear && !f.pushValue && f.type !== "board_relation") {
            const skip = fieldValue(f, record, ctx).skip;
            if (skip) writeErrors.push(skip);
          }
        }
      };
      // החלטה 4: ערך ש-Base44 לא מקבל — הערך של Base44 חוזר ל-Monday (כשיש כזה). אחרת — מוחזק.
      const canRevert = (reason) => !bBlank && revert.has(reason) && f.push !== false;
      const rejectedEdit = (reason) => (canRevert(reason) ? toMonday({ reverted: reason }) : hold.push({ ...out, reason }));
      const toBase44 = (extra = {}) => {
        const def = target.pull?.[f.field];
        const v = !def ? { skip: "not_pullable" } : extra.clear ? { value: def.many ? [] : null } : syncPullValue(def, s.monday.value);
        if (v.skip === "empty") return clearedInMonday();
        if (v.skip) return rejectedEdit(v.skip);
        // כתובת בטקסט כשיש לפנייה קואורדינטות: הן היו נשארות של הכתובת הקודמת. מוחזק עד שיש בחירת כתובת עם מיקום.
        if (def.unlessCoords && hasCoords(record)) return hold.push({ ...out, reason: "has_coordinates" });
        const dest = destOf(def, target, record, r.base44Id, ctx);
        if (dest.reason) return hold.push({ ...out, reason: dest.reason });
        const data = v.data && dest.field === def.field ? v.data : { [dest.field]: v.value };
        // revertible: אם כללי Base44 ידחו את הערך (בבדיקה היבשה) — אפשר להחזיר את הערך של Base44 ל-Monday (holdRejected).
        const revertible = canRevert("base44_rule") && !invalidForMonday(f, record, ctx);
        pull.push({ ...out, ...extra, value: v.value, entity: dest.entity, id: dest.id, to: dest.field, data, ...(revertible ? { revertible } : {}) });
      };
      // נמחק ב-Monday: עובר ל-Base44 רק בעמודה פתוחה שהמתג "לאפשר גם מחיקה" דלוק בה. אחרת הערך של Base44 חוזר.
      const clearedInMonday = () => (f.pullClear ? toBase44({ clear: true }) : rejectedEdit("monday_cleared"));
      if (f.direction === "create_only") continue;
      // הגדרות העמודות לא נקראו: לא ידוע אם העמודה פתוחה, ולכן לא דורסים אף צד.
      if (f.direction === "paused") {
        hold.push({ ...out, reason: "settings_unavailable" });
        continue;
      }
      // ערך לא תקין ב-Monday (למשל טלפון) נקרא כריק: לא נחשב מחיקה ולא נדרס — מוחזק עד שמתקנים.
      // החלטה 4: כשהערך ב-Monday לא נקרא בכלל (לא תקין, תווית לא מוכרת) והוא מלא ב-Base44 — מוחזר.
      if (s.monday.problems?.length && f.direction !== "to_monday") {
        if (mBlank) rejectedEdit("monday_invalid");
        else hold.push({ ...out, reason: "monday_invalid" });
        continue;
      }
      if (f.direction === "undecided") {
        hold.push({ ...out, reason: "undecided" });
        continue;
      }
      if (f.direction === "to_monday") {
        const snap = known?.[f.field];
        // Base44 ריק, ויש זיכרון לשדה: ערך שסונכרן ונמחק ב-Base44 (clearMonday), או עריכה חדשה ב-Monday — נמחק ב-Monday.
        // בלי clearMonday (למשל פרטי איש קשר) — רק כשהשדה היה ריק ב-Base44 גם בסנכרון האחרון: ריק שהופיע מאז יכול להיות קישור שחסר.
        // שם הפריט לא מתרוקן אף פעם (Monday לא מקבל פריט בלי שם).
        const clears = snap && f.type !== "name" && (f.clearMonday || (snap[1] === "" && editedInMonday(s, known)));
        if (!bBlank) toMonday();
        // enforce (פרטי הבנק): ריק ב-Base44 ← נמחק ב-Monday, גם כשהערך שם נערך ידנית.
        else if (f.enforce && !mBlank) toMonday({ clear: true });
        else if (clears) toMonday({ clear: true });
        else if (fill && !mBlank && !snap && target.pull?.[f.field]) toBase44();
        // בלי זיכרון: מידע שהיה ב-Monday לפני הסנכרון. לא נמחק; כש-Base44 יקבל ערך, הוא יחליף אותו.
        else if (!f.keepMonday) hold.push({ ...out, reason: "base44_empty" });
        continue;
      }
      // שני הצדדים עורכים.
      // התנגשות (השתנה בשני הצדדים, או שאין זיכרון לשדה ושני הצדדים מלאים): הצד שבכלל (conflict) מכריע, וערכו עובר לצד השני.
      // ערך ריק בצד המכריע לא מוחק — מוחזק (מחיקה לא עוברת בשלב הזה).
      const resolve = (why) => {
        if (conflict === "monday") return mBlank ? clearedInMonday() : toBase44({ conflict: why });
        return bBlank ? hold.push({ ...out, reason: "base44_cleared" }) : toMonday({ conflict: why });
      };
      const snap = known?.[f.field];
      if (!snap) {
        // שדה ריק ב-Base44 מתמלא מ-Monday: אין מה לדרוס, ובלי זה ערך ישן בעמודה שנפתחה לא היה עובר גם כשעורכים אותו.
        if (bBlank) toBase44();
        else if (mBlank) toMonday();
        // זיכרון לא זמין (תקלה, למשל הטבלה חסרה): לא מכריעים ולא דורסים — מוחזק.
        else if (!memory) hold.push({ ...out, reason: "memory_unavailable" });
        else resolve("no_memory");
        continue;
      }
      const mChanged = editedInMonday(s, known);
      const bChanged = fingerprint(s.base44.value) !== snap[1];
      if (mChanged && bChanged) resolve("both_changed");
      else if (mChanged) mBlank ? clearedInMonday() : toBase44();
      // התרוקן ב-Base44, וב-Monday עדיין הערך שסונכרן: נמחק גם ב-Monday (clearMonday). אחרת — מוחזק.
      else if (bChanged) bBlank ? (f.clearMonday ? toMonday({ clear: true }) : hold.push({ ...out, reason: "base44_cleared" })) : toMonday();
      else resolve("no_memory");
    }
    const move = groups ? groupMove(groups, item, list, push, titleOf) : null;
    if (move) push.push(move);
    const st = status ? statusPush(status, item, [...hold.map((h) => h.reason), ...writeErrors]) : null;
    if (st) push.push(st);
    if (!push.length && !pull.length && !hold.length) continue;
    // statusNow: מה כתוב עכשיו ב"סטטוס סנכרון" — לקישור שמתברר רק בכתיבה שאין לו פריט (executeRows).
    rows.push({ key: `s:${r.mondayItemId}`, itemId: r.mondayItemId, recordId: r.base44Id, name: r.name, push, pull, hold, statusNow: status ? statusNow(status, item) : null });
  }
  return finishPlan(rows, states, notLinked);
}

// חתימות וסיכום. נקרא גם אחרי holdRejected.
function finishPlan(rows, states, notLinked) {
  for (const row of rows)
    row.sig = signature([row.itemId, row.recordId, row.push, row.pull.map(({ field, entity, id, data }) => [field, entity, id, data]), row.hold.map(({ field, reason }) => [field, reason])]);
  const count = (key) => rows.reduce((n, r) => n + r[key].length, 0);
  const reasons = {};
  for (const r of rows) for (const h of r.hold) reasons[h.reason] = (reasons[h.reason] || 0) + 1;
  return {
    rows,
    states,
    sig: signature(rows.map((r) => r.sig)),
    summary: {
      pairs: states.size,
      pushFields: count("push"),
      pullFields: count("pull"),
      held: count("hold"),
      reasons,
      rowsToWrite: rows.filter((r) => r.push.length || r.pull.length).length,
      conflicts: rows.reduce((n, r) => n + [...r.push, ...r.pull].filter((x) => x.conflict).length, 0),
      notLinked,
    },
  };
}

// בלי משיכה ל-Base44 (סנכרון בשמירה): מה ש-Monday שינה נשאר לסנכרון הבא, והזיכרון שלו לא משתנה.
export function pushOnly(plan) {
  const rows = plan.rows.map((row) => ({ ...row, pull: [] })).filter((row) => row.push.length || row.hold.length);
  return finishPlan(rows, plan.states, plan.summary.notLinked);
}

// כתיבות שהבדיקה היבשה ב-Base44 דחתה (כללי הישות, למשל "משתתפים בפועל רק אחרי שההרצאה התקיימה"). rejected: Map("ישות:מזהה" ← הודעה).
// החלטה 4: שדה שאפשר להחזיר (revertible) — הערך של Base44 נכתב חזרה ל-Monday. רק כשזה השדה היחיד שנכתב לאותה רשומה,
// כי הדחייה היא של כל הכתיבה לרשומה, ואסור להחזיר שינוי תקין שנכתב יחד איתו. אחרת — מוחזק, עם ההודעה, ולא ננסה בסנכרון.
export function holdRejected(plan, rejected) {
  if (!rejected?.size) return plan;
  const keyOf = (p) => `${p.entity}:${p.id}`;
  const perTarget = new Map();
  for (const row of plan.rows) for (const p of row.pull) perTarget.set(keyOf(p), (perTarget.get(keyOf(p)) || 0) + 1);
  const rows = plan.rows.map((row) => {
    const bad = row.pull.filter((p) => rejected.has(keyOf(p)));
    if (!bad.length) return row;
    const back = bad.filter((p) => p.revertible && perTarget.get(keyOf(p)) === 1);
    const held = bad.filter((p) => !back.includes(p));
    return {
      ...row,
      pull: row.pull.filter((p) => !rejected.has(keyOf(p))),
      push: [...row.push, ...back.map(({ field, label, monday, base44, entity, id }) => ({ field, label, monday, base44, reverted: "base44_rule", message: rejected.get(`${entity}:${id}`) }))],
      hold: [...row.hold, ...held.map(({ field, label, monday, base44, entity, id }) => ({ field, label, monday, base44, reason: "base44_rule", message: rejected.get(`${entity}:${id}`) }))],
    };
  });
  return finishPlan(rows, plan.states, plan.summary.notLinked);
}

// הכתיבות ל-Base44 של התוכנית, לפי רשומת יעד: [{ entity, id, data }].
export function pullTargets(rows) {
  const byTarget = new Map();
  for (const row of rows)
    for (const p of row.pull) {
      const k = `${p.entity}:${p.id}`;
      if (!byTarget.has(k)) byTarget.set(k, { key: k, entity: p.entity, id: p.id, data: {} });
      Object.assign(byTarget.get(k).data, p.data);
    }
  return [...byTarget.values()];
}

// הזיכרון החדש, מהמצב שנקרא עכשיו: לכל זוג מקושר, לכל שדה בזיכרון (memoryFields) — אם הצדדים זהים, הטביעות שלהם.
// שדה שעדיין שונה (מוחזק) שומר את הטביעה הקודמת, כדי שההחזקה תישאר עד שמחליטים.
export function nextMemory({ spec, states, previous }) {
  const fields = new Set(memoryFields(spec));
  const out = new Map();
  for (const [itemId, { recordId, list }] of states) {
    const old = previous?.get(itemId);
    const keep = old && old.r === recordId ? old.f : {};
    const f = { [SHOWN_MARK]: ["1", ""] };
    for (const s of list) {
      if (!fields.has(s.f.field)) continue;
      // עריכה שעוד לא הוחזרה (strayEdit) לא נרשמת כ"סונכרנה", כדי שהסנכרון הבא ינסה שוב.
      if (s.same && !strayEdit(s, keep)) f[s.f.field] = [mondayPrint(s.monday), fingerprint(s.base44.value)];
      else if (keep[s.f.field]) f[s.f.field] = keep[s.f.field];
    }
    out.set(itemId, { r: recordId, f });
  }
  return out;
}
