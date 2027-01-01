// שדות שאדמין הוסיף: הגדרת השדה ב-CustomField (משותפת לכל המרצים), והערך של כל מרצה ב-CustomFieldValue.
// טבלה נפרדת ולא שדה ב-Lecturer: את הרשומה של המרצה גם המרצה קורא, והשדות האלה לאדמין בלבד,
// חוץ משדה שאדמין סימן במפורש שגם המרצה רואה (lecturer_access = "edit"). את הערך עצמו השרת מחזיר רק למרצה שלו.
import { valueError } from "@/lib/custom-fields";
import { recordSettingChange } from "@/lib/setting-history.server";

const OWNER = "lecturer";
const AREA = "lecturer_fields";
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const clean = (v) => String(v || "").trim().replace(/\s+/g, " ");
const fail = (message, key = "_form") => ({ ok: false, errors: { [key]: message } });
const NO_TABLES = "השדה לא נשמר: במסד הנתונים חסרות הטבלאות CustomField ו-CustomFieldValue. צריך להוסיף אותן ב-Base44";

// recordId ריק = לכל המרצים.
const toField = (r) => ({ id: r.id, section: r.section, label: r.label, type: r.field_type, options: r.options || [], hidden: !!r.is_hidden, recordId: r.record_id || "", shared: r.lecturer_access === "edit" });
const accessOf = (shared) => (shared ? "edit" : "");
const allFields = async (s) => rowsOf(await s.entities.CustomField.filter({ owner: OWNER }, { sort: "created_date", limit: 2000 })).map(toField);
const appliesTo = (field, recordId) => !field.recordId || field.recordId === recordId;
// כפילות (שתי שמירות במקביל): הערך האחרון שנשמר קובע.
const valueRows = async (s, query) => rowsOf(await s.entities.CustomFieldValue.filter(query, { sort: "-updated_date", limit: 1000 }));

export async function loadLecturerFields(service, recordId) {
  // לפני שהטבלאות נוצרו במסד הכרטיס נטען כרגיל, בלי שדות נוספים.
  const [fields, rows] = await Promise.all([allFields(service), valueRows(service, { record_id: recordId })]).catch(() => [[], []]);
  const values = {};
  for (const r of rows) if (!(r.field_id in values)) values[r.field_id] = r.value || "";
  return { fields: fields.filter((f) => appliesTo(f, recordId)), values };
}

// מה שהמרצה רואה וממלא בפרופיל שלו: רק שדות שסומנו לכך, ורק הערכים שלו.
export async function loadSharedFields(service, recordId) {
  const { fields, values } = await loadLecturerFields(service, recordId);
  return fields.filter((f) => f.shared && !f.hidden).map(({ id, section, label, type, options }) => ({ id, section, label, type, options, value: values[id] || "" }));
}

const NOT_SHARED = "השדה נשמר, אבל המרצים עוד לא רואים אותו: במסד הנתונים חסר השדה lecturer_access בטבלה CustomField. צריך להוסיף אותו ב-Base44";
const KEPT_PRIVATE = "השדה פתוח לכל המרצים, אבל רק אדמין רואה אותו: אצל מרצה אחר כבר היה שדה כזה שרק אדמין ראה. אם מה שמולא שם מתאים למרצים, אפשר לשנות את זה בעריכת השדה";

// הרישום ביומן ההגדרות לא חוסם: ההחזרה כאן היא הצגה מחדש או שינוי שם, ולא תלויה בו.
const log = (service, user, action, summary, undo) =>
  recordSettingChange(service, { area: AREA, action, summary, undo, user }).catch((e) => console.error("[custom-fields] history failed", String(e?.message || e)));

const keyOf = (label) => label.toLocaleLowerCase();
const cleanOptions = (options) => [...new Set((options || []).map(clean).filter(Boolean))];

// שני שדות באותו שם לא יופיעו באותו כרטיס. field: השדה כפי שיישמר.
function check(fields, field) {
  if (!field.label) return fail("צריך לכתוב שם לשדה", "label");
  if (field.type === "choice" && field.options.length < 2) return fail("צריך לפחות שתי אפשרויות", "options");
  const dup = fields.find((f) => f.id !== field.id && keyOf(f.label) === keyOf(field.label) && (appliesTo(f, field.recordId) || (!field.recordId && !f.hidden)));
  if (!dup) return null;
  if (dup.recordId && dup.recordId !== field.recordId) return fail(`השדה ״${dup.label}״ כבר קיים אצל מרצה אחר`, "label");
  return fail(dup.hidden ? `השדה ״${dup.label}״ כבר קיים, אבל מוסתר. אפשר להחזיר אותו מ״שדות מוסתרים״` : `השדה ״${dup.label}״ כבר קיים`, "label");
}

// שדות אישיים באותו שם אצל מרצים אחרים, שייבלעו בשדה כשהוא נפתח לכולם.
const twinsOf = (fields, field) => fields.filter((f) => f.id !== field.id && f.recordId && f.recordId !== field.recordId && !f.hidden && keyOf(f.label) === keyOf(field.label));
function wideError(fields, field) {
  if (fields.some((f) => f.id !== field.id && !f.recordId && keyOf(f.label) === keyOf(field.label))) return fail(`כבר יש שדה ״${field.label}״ לכל המרצים`, "label");
  return twinsOf(fields, field).some((t) => t.type !== field.type) ? fail(`אצל מרצה אחר כבר יש שדה ״${field.label}״ מסוג אחר. צריך לתת שם אחר`, "label") : null;
}
// פתיחה לכל המרצים. קודם עוברים הערכים של השדות התאומים, ורק בסוף השדה נפתח — אפשר להריץ שוב אחרי עצירה באמצע.
async function widen(service, fields, field) {
  const twins = twinsOf(fields, field);
  const options = field.type === "choice" ? [...new Set([...field.options, ...twins.flatMap((t) => t.options)])] : field.options;
  for (const twin of twins) {
    for (const row of await valueRows(service, { field_id: twin.id })) await service.entities.CustomFieldValue.update(row.id, { field_id: field.id });
    await service.entities.CustomField.delete(twin.id);
  }
  // מה שנכתב אצל מרצה אחר כשרק אדמין ראה לא נחשף למרצה בעקבות האיחוד.
  const shared = field.shared && twins.every((t) => t.shared);
  return service.entities.CustomField.update(field.id, { record_id: "", options, lecturer_access: accessOf(shared) });
}

export async function createLecturerField(service, data, user) {
  const def = { label: clean(data.label), type: data.type, options: data.type === "choice" ? cleanOptions(data.options) : [], recordId: data.recordId, shared: !!data.shared };
  let created = null;
  try {
    // גם טבלת הערכים צריכה להיות קיימת, אחרת היה נוצר שדה שאי אפשר למלא.
    const [fields] = await Promise.all([allFields(service), valueRows(service, { record_id: "-" })]);
    const bad = check(fields, def) || (data.forAll ? wideError(fields, def) : null);
    if (bad) return bad;
    if (!rowsOf(await service.entities.Lecturer.filter({ id: data.recordId }, { limit: 1 })).length) return fail("המרצה לא נמצא");
    const row = await service.entities.CustomField.create({
      owner: OWNER, record_id: data.recordId, section: data.section, label: def.label, field_type: def.type, options: def.options, is_hidden: false, lecturer_access: accessOf(def.shared),
    });
    created = toField(row);
    // המסד מתעלם בשקט מעמודה שחסרה בו, ואז שדה אישי היה מופיע אצל כולם.
    if (created.recordId !== data.recordId) { await service.entities.CustomField.delete(created.id); return fail(NO_TABLES); }
    const missing = def.shared && !created.shared;
    if (data.forAll) created = toField({ ...row, ...(await widen(service, fields, created)) });
    await log(service, user, "create", `נוסף שדה ${data.forAll ? "לכל המרצים" : "למרצה אחד"}: ״${def.label}״`, { fieldId: created.id });
    return { ok: true, field: created, warning: missing ? NOT_SHARED : def.shared && !created.shared ? KEPT_PRIVATE : undefined };
  } catch (error) {
    console.error("[custom-fields] create failed", String(error?.message || error));
    return created ? { ok: true, field: created, warning: "השדה נוסף רק למרצה הזה. אפשר לפתוח אותו לכל המרצים בעריכת השדה" } : fail(NO_TABLES);
  }
}

// שינוי שם, אפשרויות, הסתרה, או פתיחה לכל המרצים. הסוג לא משתנה, כדי שערכים שכבר מולאו יישארו תקינים.
export async function updateLecturerField(service, { id, label, options, hidden, forAll, shared }, user) {
  const fields = await allFields(service);
  const field = fields.find((f) => f.id === id);
  if (!field) return fail("השדה לא נמצא");
  const next = { ...field, label: label === undefined ? field.label : clean(label), options: field.type === "choice" && options ? cleanOptions(options) : field.options, hidden: hidden ?? field.hidden, shared: shared ?? field.shared };
  const wide = !!forAll && !!field.recordId;
  const bad = check(fields, next) || (wide ? wideError(fields, next) : null);
  if (bad) return bad;
  let row = await service.entities.CustomField.update(id, { label: next.label, options: next.options, is_hidden: next.hidden, lecturer_access: accessOf(next.shared) });
  const missing = toField(row).shared !== next.shared;
  if (wide) row = await widen(service, fields, { ...next, shared: next.shared && !missing });
  const saved = toField({ ...row, id });
  const toggled = next.hidden !== field.hidden;
  const action = wide ? "widen" : toggled ? (next.hidden ? "hide" : "show") : "update";
  const verb = { widen: "נפתח לכל המרצים שדה", hide: "הוסתר שדה של מרצים", show: "הוחזר שדה של מרצים", update: "עודכן שדה של מרצים" }[action];
  await log(service, user, action, `${verb}: ״${field.label}״${next.label !== field.label ? ` ← ״${next.label}״` : ""}${saved.shared !== field.shared ? (saved.shared ? " (גם המרצה רואה)" : " (רק אדמין רואה)") : ""}`, { fieldId: id, before: field });
  return { ok: true, field: saved, warning: missing ? NOT_SHARED : next.shared && !saved.shared ? KEPT_PRIVATE : undefined };
}

// אותו ערך אחד לשני הצדדים: גם העריכה של אדמין וגם של המרצה (byLecturer) נשמרות כאן, והשמירה האחרונה קובעת.
export async function saveLecturerFieldValue(service, { fieldId, recordId, value, byLecturer = false }) {
  const [fields, rows, lecturers] = await Promise.all([
    allFields(service), valueRows(service, { field_id: fieldId, record_id: recordId }), service.entities.Lecturer.filter({ id: recordId }, { limit: 1 }).then(rowsOf),
  ]);
  const field = fields.find((f) => f.id === fieldId);
  if (!field || field.hidden || !appliesTo(field, recordId) || (byLecturer && !field.shared)) return fail("השדה כבר לא מופיע כאן. רעננו את העמוד");
  if (!lecturers.length) return fail("המרצה לא נמצא");
  const v = value.trim();
  const error = valueError(field, v, rows[0]?.value);
  if (error) return fail(error);
  if (rows.length) await service.entities.CustomFieldValue.update(rows[0].id, { value: v });
  else if (v) await service.entities.CustomFieldValue.create({ field_id: fieldId, record_id: recordId, value: v });
  return { ok: true, value: v, before: rows[0]?.value || "" };
}

// מרצה שנמחק: מה שנשמר עליו בשדות הנוספים נמחק איתו, וגם השדות שהיו רק שלו.
export async function deleteFieldValues(service, recordId) {
  if (!recordId) return;
  await service.entities.CustomFieldValue.deleteMany({ record_id: recordId });
  await service.entities.CustomField.deleteMany({ owner: OWNER, record_id: recordId });
}
