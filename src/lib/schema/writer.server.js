// נקודת הכתיבה היחידה לישויות הסכמה. כל יצירה, עדכון ומחיקה עוברים כאן.
// mode "app": כללי שלמות + כללי תהליך + השלמות אוטומטיות. mode "import": כללי שלמות בלבד.
import { SPECS, RESTRICT, CASCADE, ENTITY_LABELS } from "@/lib/schema/specs";
import { logInquiryChange } from "@/lib/schema/inquiry-log.server";
import { isEmpty, normalizePhone } from "@/lib/schema/fields";
import { makeDb } from "@/lib/schema/db.server";
import { checkIntegrity } from "@/lib/schema/integrity.server";
import { PROCESS } from "@/lib/schema/process.server";
import { AUTOFILL } from "@/lib/schema/autofill.server";
import { AFTER } from "@/lib/schema/automation.server";
import { logChange, logDelete } from "@/lib/schema/activity-log.server";
import { deleteFieldValues } from "@/lib/custom-fields.server";
import { takeInquiryNumber, settleInquiryNumber } from "@/lib/schema/inquiry-number.server";

const BUILTIN = new Set(["id", "created_date", "updated_date", "created_by_id", "created_by", "is_sample"]);
const canon = (v) => JSON.stringify(isEmpty(v) ? null : v);
const fail = (errors) => ({ ok: false, errors });

function preparePatch(spec, data, err) {
  const patch = {};
  for (const [key, raw] of Object.entries(data || {})) {
    if (BUILTIN.has(key)) continue;
    const fs = spec[key];
    if (!fs) { err(key, "שדה לא מוכר בסכמה"); continue; }
    let v = typeof raw === "string" ? raw.trim() : raw;
    if (isEmpty(v)) v = fs.t === "strings" ? [] : null;
    else if (fs.phone && typeof v === "string") v = normalizePhone(v);
    patch[key] = v;
  }
  return patch;
}

// סנכרון עם Monday אחרי שמירה בממשק (מצב app בלבד): ברקע, בלי לעכב את השמירה. ראו monday/sync/auto.server.
// מחזיר הודעה רק כשהסנכרון לא ברקע ונכשל. כשל בטעינה לא מפיל את השמירה.
// hold (מערך): הסנכרון נדחה — האירוע נאסף, ונשלח רק ב-releaseMondaySync (למשל אחרי שכל הטופס נשמר).
async function mondayAfterSave(args, hold = null) {
  try {
    const { saveEvent, queueMondaySync } = await import("@/lib/monday/sync/auto.server");
    const event = saveEvent(args);
    if (Array.isArray(hold)) {
      if (event) hold.push(event);
      return null;
    }
    return await queueMondaySync(args.service, event);
  } catch {
    return null;
  }
}

// שליחת האירועים שנאספו ב-hold, יחד. מחזיר הודעה רק כשהסנכרון לא ברקע ונכשל.
export async function releaseMondaySync(service, hold) {
  if (!Array.isArray(hold) || !hold.length) return null;
  try {
    const { queueMondaySync } = await import("@/lib/monday/sync/auto.server");
    return await queueMondaySync(service, hold.splice(0));
  } catch {
    return null;
  }
}

// db: מסד חלופי (למשל בזיכרון לבדיקה יבשה) · dryRun: מריץ את כל הבדיקות בלי לכתוב.
// mondayHold (מערך): הסנכרון עם Monday נדחה עד releaseMondaySync — גם בשמירות ההמשך של השמירה הזו.
export async function saveRecord({ service, entity, id, data, mode = "app", actor = {}, db: injected, dryRun = false, mondayHold = null }) {
  const spec = SPECS[entity];
  if (!spec) throw new Error(`Unknown entity: ${entity}`);
  const db = injected || makeDb(service);
  const isCreate = !id;
  const before = isCreate ? {} : await db.get(entity, id);
  if (!before) return fail({ _form: "הרשומה לא נמצאה" });

  const errors = {};
  const err = (field, msg) => { if (!errors[field]) errors[field] = msg; };
  const patch = preparePatch(spec, data, err);
  // מספר הפנייה ניתן רק על ידי המערכת, ולא משתנה אחר כך.
  if (entity === "Opportunity" && "inquiry_number" in patch) {
    if (isCreate) delete patch.inquiry_number;
    else if (canon(patch.inquiry_number) === canon(before.inquiry_number)) delete patch.inquiry_number;
    else err("inquiry_number", "מספר הפנייה קבוע ואי אפשר לשנות אותו");
  }
  if (isCreate) {
    for (const [f, fs] of Object.entries(spec)) if ("default" in fs && isEmpty(patch[f])) patch[f] = fs.default;
  }

  const rec = { ...before, ...patch };
  const changed = (f) => (isCreate ? !isEmpty(rec[f]) : f in patch && canon(before[f]) !== canon(patch[f]));
  const set = (f, v) => { patch[f] = v; rec[f] = v; };
  const ctx = { service, db, id, isCreate, before, rec, patch, changed, set, err, errors, actor };

  if (mode === "app") {
    await AUTOFILL[entity]?.(ctx);
    if (spec.monday_item_id && changed("monday_item_id"))
      err("monday_item_id", "מזהה Monday נקבע רק בסנכרון או בייבוא — ריק ברשומות שנוצרו במערכת");
  }

  await checkIntegrity(entity, ctx);
  if (mode === "app" && !Object.keys(errors).length) await PROCESS[entity]?.(ctx);
  if (Object.keys(errors).length) return fail(errors);
  if (dryRun) return { ok: true, record: { ...rec } };

  let record;
  if (isCreate) {
    // מספר פנייה: אם המונה לא זמין (למשל לפני שהטבלה נוצרה במסד) — הפנייה נפתחת בלי מספר ולא נכשלת.
    if (entity === "Opportunity") patch.inquiry_number = await takeInquiryNumber(db).catch(() => null);
    const payload = Object.fromEntries(Object.entries(patch).filter(([, v]) => !isEmpty(v)));
    record = await db.create(entity, payload);
    if (entity === "Opportunity" && record.inquiry_number) record = await settleInquiryNumber(db, record).catch(() => record);
  } else if (!Object.keys(patch).length) {
    return { ok: true, record: before };
  } else {
    record = await db.update(entity, id, patch);
  }

  const log = mode === "app" && !dryRun ? await logChange({ db, entity, isCreate, before, record, patch, actor }) : null;
  if (mode === "app" && entity === "Opportunity") await logInquiryChange({ ...ctx, record });

  // פעולות המשך — גם הן דרך saveRecord, כמשתמש מערכת.
  let warnings = null;
  if (mode === "app" && AFTER[entity]) {
    const save = (args) => saveRecord({ service, mode: "app", actor: { ...actor, system: true }, mondayHold, ...args });
    const follow = await AFTER[entity]({ ...ctx, record, save });
    if (follow?.ok === false && follow.rollback) return fail(follow.errors);
    if (follow?.ok === false) warnings = follow.errors;
  }
  if (mode === "app") {
    const note = await mondayAfterSave({ service, entity, record, before, isCreate, changed }, mondayHold);
    if (note) warnings = { ...(warnings || {}), _form: warnings?._form ? `${warnings._form} · ${note}` : note };
  }
  return warnings ? { ok: true, record, log, warnings } : { ok: true, record, log };
}

export async function deleteRecord({ service, entity, id, actor = {} }) {
  if (!SPECS[entity]) throw new Error(`Unknown entity: ${entity}`);
  const db = makeDb(service);
  const existing = await db.get(entity, id);
  if (!existing) return fail({ _form: "הרשומה לא נמצאה" });

  for (const [child, field] of RESTRICT[entity] || []) {
    if ((await db.find(child, { [field]: id }, 1)).length)
      return fail({ _form: `אי אפשר למחוק: יש רשומת ${ENTITY_LABELS[child]} שמקושרת לרשומה הזו` });
  }
  for (const [child, field] of CASCADE[entity] || []) await db.removeMany(child, { [field]: id });
  // לא ב-CASCADE: לפני שהטבלה נוצרה במסד, מחיקת מרצה צריכה להמשיך לעבוד.
  if (entity === "Lecturer") await deleteFieldValues(service, id).catch(() => null);
  await db.remove(entity, id);
  await logDelete({ db, entity, record: existing, actor });
  // ערך שהוסר מפנייה: עמודת הערכים בבורד המכירות מתעדכנת. מחיקה של רשומות אחרות לא עוברת ל-Monday (החלטה פתוחה).
  if (entity === "OpportunityValue") await mondayAfterSave({ service, entity, record: existing, deleted: true, changed: () => true });
  return { ok: true };
}