// ניהול ערכים ונושאים מההגדרות — לוגיקת שרת.
// ערך לא נמחק אף פעם: הסתרה מורידה אותו מהבחירה, ופניות ודוחות ישנים ממשיכים להציג אותו.
// כל שינוי נרשם ב-SettingChange לפני שהוא מתבצע, יחד עם מה שצריך כדי להחזיר אותו. בלי רישום אין שינוי.
import { saveRecord } from "@/lib/schema/writer.server";
import { recordSettingChange, loadSettingChanges, getSettingChange, markSettingChangeUndone } from "@/lib/setting-history.server";
import { labelOf } from "@/lib/enum-labels";

export const AREA = "values";
const LINKS = 5000;
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const clean = (name) => String(name || "").trim().replace(/\s+/g, " ");
const keyOf = (name) => clean(name).toLocaleLowerCase();
const fail = (message) => ({ ok: false, errors: { _form: message } });
const firstError = (res) => Object.values(res?.errors || {})[0] || "השמירה נכשלה";
const NOT_PUBLISHED = "השינוי לא נשמר: במסד הנתונים חסרים הטבלה SettingChange או השדה is_hidden בטבלה Value. צריך להוסיף אותם ב-Base44";
const CHANGED_SINCE = "הדבר הזה השתנה שוב מאז, ולכן אי אפשר להחזיר אותו אוטומטית";

const allValues = async (s) => rowsOf(await s.entities.Value.filter({}, { sort: "value_name", limit: 500 }));
const findValue = async (s, id) => rowsOf(await s.entities.Value.filter({ id }, { limit: 1 }))[0] || null;
const linksOfValue = async (s, id) => rowsOf(await s.entities.LecturerTopic.filter({ value_id: id }, { limit: LINKS }));
const inquiriesOfValue = async (s, id) => rowsOf(await s.entities.OpportunityValue.filter({ value_id: id }, { limit: LINKS }));
const actorOf = (user) => ({ userId: user.id, isAdmin: true });

// הרישום ביומן קודם לשינוי. אם הטבלה עוד לא פורסמה ב-Base44 — עוצרים כאן, לפני שמשהו השתנה.
async function record(service, user, action, summary, undo) {
  try {
    const row = await recordSettingChange(service, { area: AREA, action, summary, undo, user });
    return row?.id ? { ok: true, id: row.id } : fail(NOT_PUBLISHED);
  } catch (error) {
    console.error("[values] history write failed", String(error?.message || error));
    return fail(NOT_PUBLISHED);
  }
}
// השינוי עצמו נכשל בלי שום השפעה — שורת היומן שנרשמה מראש יורדת.
const dropRecord = (service, id) => service.entities.SettingChange.delete(id).catch(() => null);

export async function loadValuesAdmin(service) {
  const [values, topics, inquiries, lecturers, history] = await Promise.all([
    allValues(service),
    service.entities.LecturerTopic.filter({ is_active: true }, { limit: LINKS }).then(rowsOf),
    service.entities.OpportunityValue.filter({}, { limit: LINKS }).then(rowsOf),
    service.entities.Lecturer.filter({}, { sort: "full_name", limit: 1000 }).then(rowsOf),
    // לפני שהטבלה פורסמה: המסך נטען, רק בלי היסטוריה.
    loadSettingChanges(service, AREA).catch(() => []),
  ]);
  const lecturerOf = new Map(lecturers.map((l) => [l.id, l]));
  const byValue = new Map();
  const perLecturer = new Map();
  for (const t of topics) {
    if (!lecturerOf.has(t.lecturer_id)) continue;
    byValue.set(t.value_id, [...(byValue.get(t.value_id) || []), t.lecturer_id]);
    perLecturer.set(t.lecturer_id, (perLecturer.get(t.lecturer_id) || 0) + 1);
  }
  const used = new Map();
  for (const l of inquiries) used.set(l.value_id, (used.get(l.value_id) || new Set()).add(l.opportunity_id));
  return {
    values: values.map((v) => {
      const lecturerIds = byValue.get(v.id) || [];
      const active = lecturerIds.filter((id) => lecturerOf.get(id).lecturer_stage === "active").length;
      return {
        id: v.id, name: v.value_name || "", type: v.value_type, typeLabel: labelOf("value_type", v.value_type), hidden: !!v.is_hidden,
        lecturerIds, activeLecturers: active, inquiries: used.get(v.id)?.size || 0,
      };
    }),
    lecturers: lecturers.filter((l) => l.full_name?.trim()).map((l) => ({
      id: l.id, name: l.full_name.trim(), stage: l.lecturer_stage, stageLabel: labelOf("lecturer_stage", l.lecturer_stage), count: perLecturer.get(l.id) || 0,
    })),
    history,
  };
}

// שם כפול — גם כשההבדל הוא רק רווחים או אותיות גדולות, וגם מול ערך מוסתר.
async function nameError(service, name, exceptId) {
  const n = clean(name);
  if (!n) return "צריך לכתוב שם";
  const dup = (await allValues(service)).find((v) => v.id !== exceptId && keyOf(v.value_name) === keyOf(n));
  if (!dup) return null;
  return dup.is_hidden ? `״${dup.value_name}״ כבר קיים, אבל מוסתר. אפשר להחזיר אותו מהרשימה ״מוסתרים״` : `״${dup.value_name}״ כבר קיים ברשימה`;
}

// שיוך מרצים לערך. מחזיר מי נוסף, מי הוסר ומי נכשל (למשל מרצה שכבר יש לו 5 ערכים).
async function setLinks(service, valueId, { add = [], remove = [] }, user) {
  const links = await linksOfValue(service, valueId);
  const save = (id, data) => saveRecord({ service, entity: "LecturerTopic", id, data, actor: actorOf(user) });
  const done = { added: [], removed: [], failed: [] };
  for (const [lecturerId, on] of [...remove.map((id) => [id, false]), ...add.map((id) => [id, true])]) {
    const link = links.find((l) => l.lecturer_id === lecturerId);
    if (!!link?.is_active === on) continue;
    const res = await (link ? save(link.id, { is_active: on }) : save(undefined, { lecturer_id: lecturerId, value_id: valueId, is_active: true }))
      .catch((e) => ({ ok: false, errors: { _form: e?.message } }));
    if (res.ok) done[on ? "added" : "removed"].push(lecturerId);
    else done.failed.push({ lecturerId, message: firstError(res) });
  }
  return done;
}

async function failedText(service, failed) {
  if (!failed.length) return null;
  const rows = rowsOf(await service.entities.Lecturer.filter({ id: { $in: failed.map((f) => f.lecturerId) } }, { limit: 200 }).catch(() => []));
  return failed.map((f) => `${rows.find((l) => l.id === f.lecturerId)?.full_name || "מרצה"}: ${f.message}`).join(" · ");
}

export async function createValue(service, { name, type, lecturerIds = [] }, user) {
  const n = clean(name);
  const error = await nameError(service, n);
  if (error) return { ok: false, errors: { name: error } };
  const res = await saveRecord({ service, entity: "Value", data: { value_name: n, value_type: type }, actor: actorOf(user) });
  if (!res.ok) return res;
  // ההחזרה של הוספה היא הסתרה, ולכן צריך את המזהה — הרישום כאן אחרי היצירה, ואם הוא נכשל הערך החדש יורד.
  const log = await record(service, user, "create", `נוסף ${labelOf("value_type", type)}: ״${n}״`, { valueId: res.record.id });
  if (!log.ok) {
    await service.entities.Value.delete(res.record.id).catch(() => null);
    return log;
  }
  const links = await setLinks(service, res.record.id, { add: lecturerIds }, user);
  return { ok: true, id: res.record.id, warning: await failedText(service, links.failed) };
}

async function writeName(service, value, name, user) {
  return saveRecord({ service, entity: "Value", id: value.id, data: { value_name: name }, actor: actorOf(user) });
}

export async function renameValue(service, { id, name }, user) {
  const value = await findValue(service, id);
  if (!value) return fail("הערך לא נמצא");
  const n = clean(name);
  if (n === value.value_name) return { ok: true };
  const error = await nameError(service, n, id);
  if (error) return { ok: false, errors: { name: error } };
  const log = await record(service, user, "rename", `שינוי שם: ״${value.value_name}״ ← ״${n}״`, { valueId: id, from: value.value_name, to: n });
  if (!log.ok) return log;
  const res = await writeName(service, value, n, user);
  if (!res.ok) { await dropRecord(service, log.id); return res; }
  return { ok: true };
}

// Base44 מתעלם בשקט משדה שעוד לא פורסם — ולכן קוראים שוב ובודקים שההסתרה באמת נשמרה.
async function writeHidden(service, id, hidden, user) {
  const res = await saveRecord({ service, entity: "Value", id, data: { is_hidden: hidden }, actor: actorOf(user) });
  if (!res.ok) return res;
  return !!(await findValue(service, id))?.is_hidden === hidden ? { ok: true } : fail(NOT_PUBLISHED);
}

export async function setValueHidden(service, { id, hidden }, user) {
  const value = await findValue(service, id);
  if (!value) return fail("הערך לא נמצא");
  if (!!value.is_hidden === hidden) return { ok: true };
  const log = await record(service, user, hidden ? "hide" : "show", `${hidden ? "הוסתר" : "הוחזר לרשימה"}: ״${value.value_name}״`, { valueId: id, hidden });
  if (!log.ok) return log;
  const res = await writeHidden(service, id, hidden, user);
  if (!res.ok) await dropRecord(service, log.id);
  return res;
}

export async function setValueLecturers(service, { id, lecturerIds }, user) {
  const value = await findValue(service, id);
  if (!value) return fail("הערך לא נמצא");
  const current = (await linksOfValue(service, id)).filter((l) => l.is_active).map((l) => l.lecturer_id);
  const plan = { add: lecturerIds.filter((l) => !current.includes(l)), remove: current.filter((l) => !lecturerIds.includes(l)) };
  if (!plan.add.length && !plan.remove.length) return { ok: true };
  const what = [plan.add.length && `נוספו ${plan.add.length}`, plan.remove.length && `הוסרו ${plan.remove.length}`].filter(Boolean).join(", ");
  const log = await record(service, user, "lecturers", `מרצים של ״${value.value_name}״: ${what}`, { valueId: id, ...plan });
  if (!log.ok) return log;
  const done = await setLinks(service, id, plan, user);
  if (!done.added.length && !done.removed.length) {
    await dropRecord(service, log.id);
    return fail(await failedText(service, done.failed));
  }
  // ההחזרה נוגעת רק במה שבאמת השתנה.
  if (done.failed.length) {
    const real = [done.added.length && `נוספו ${done.added.length}`, done.removed.length && `הוסרו ${done.removed.length}`].filter(Boolean).join(", ");
    await service.entities.SettingChange.update(log.id, {
      summary: `מרצים של ״${value.value_name}״: ${real}`, undo_data: JSON.stringify({ valueId: id, add: done.added, remove: done.removed }),
    }).catch(() => null);
  }
  return { ok: true, warning: await failedText(service, done.failed) };
}

// איחוד כפילויות: כל המרצים והפניות של from עוברים ל-into, ו-from מוסתר.
export async function mergeValues(service, { fromId, intoId }, user) {
  if (fromId === intoId) return fail("צריך לבחור שני ערכים שונים");
  const [from, into] = await Promise.all([findValue(service, fromId), findValue(service, intoId)]);
  if (!from || !into) return fail("הערך לא נמצא");
  if (into.is_hidden) return fail("אי אפשר לאחד לתוך ערך מוסתר");
  const [fromLinks, intoLinks, fromInq, intoInq] = await Promise.all([
    linksOfValue(service, fromId), linksOfValue(service, intoId), inquiriesOfValue(service, fromId), inquiriesOfValue(service, intoId),
  ]);
  const lecturers = fromLinks.filter((l) => l.is_active).map((l) => l.lecturer_id);
  const had = new Set(intoLinks.filter((l) => l.is_active).map((l) => l.lecturer_id));
  const inquiries = new Set(intoInq.map((l) => l.opportunity_id));
  const undo = {
    fromId, intoId, wasHidden: !!from.is_hidden, lecturers, addedLecturers: lecturers.filter((l) => !had.has(l)),
    moved: fromInq.filter((l) => !inquiries.has(l.opportunity_id)).map((l) => l.opportunity_id),
    both: fromInq.filter((l) => inquiries.has(l.opportunity_id)).map((l) => l.opportunity_id),
  };
  const log = await record(service, user, "merge", `איחוד: ״${from.value_name}״ לתוך ״${into.value_name}״`, undo);
  if (!log.ok) return log;
  // קודם ההסתרה: אם השדה עוד לא פורסם במסד, עוצרים לפני שמשהו זז.
  const hid = await writeHidden(service, fromId, true, user);
  if (!hid.ok) { await dropRecord(service, log.id); return hid; }
  const stopped = "האיחוד נעצר באמצע. אפשר ללחוץ ״החזרה״ ביומן השינויים ולנסות שוב";
  try {
    // קודם מורידים את הישן ואז מוסיפים את החדש, כדי לא לחרוג ממגבלת 5 הערכים למרצה.
    const off = await setLinks(service, fromId, { remove: lecturers }, user);
    const on = await setLinks(service, intoId, { add: undo.addedLecturers }, user);
    if (off.failed.length || on.failed.length) return fail(stopped);
    for (const l of fromInq) {
      if (inquiries.has(l.opportunity_id)) await service.entities.OpportunityValue.delete(l.id);
      else { await service.entities.OpportunityValue.update(l.id, { value_id: intoId }); inquiries.add(l.opportunity_id); }
    }
  } catch (error) {
    console.error("[values] merge stopped", String(error?.message || error));
    return fail(stopped);
  }
  return { ok: true };
}

const UNDO = {
  create: async (s, u, user) => writeHidden(s, u.valueId, true, user),
  async rename(s, u, user) {
    const value = await findValue(s, u.valueId);
    if (value?.value_name !== u.to) return fail(CHANGED_SINCE);
    const error = await nameError(s, u.from, u.valueId);
    return error ? fail(error) : writeName(s, value, u.from, user);
  },
  async hide(s, u, user) {
    if (!!(await findValue(s, u.valueId))?.is_hidden !== u.hidden) return fail(CHANGED_SINCE);
    return writeHidden(s, u.valueId, !u.hidden, user);
  },
  async lecturers(s, u, user) {
    const done = await setLinks(s, u.valueId, { add: u.remove, remove: u.add }, user);
    return done.failed.length ? fail(await failedText(s, done.failed)) : { ok: true };
  },
  // אפשר להריץ שוב אחרי עצירה באמצע: כל צעד בודק מה המצב עכשיו.
  async merge(s, u, user) {
    const into = await findValue(s, u.intoId);
    if (!into || !(await findValue(s, u.fromId))) return fail(CHANGED_SINCE);
    const off = await setLinks(s, u.intoId, { remove: u.addedLecturers }, user);
    const on = await setLinks(s, u.fromId, { add: u.lecturers }, user);
    const [now, back] = await Promise.all([inquiriesOfValue(s, u.intoId), inquiriesOfValue(s, u.fromId)]);
    const already = new Set(back.map((l) => l.opportunity_id));
    for (const oppId of u.moved) {
      const link = now.find((l) => l.opportunity_id === oppId);
      if (link && !already.has(oppId)) await s.entities.OpportunityValue.update(link.id, { value_id: u.fromId });
    }
    for (const oppId of u.both) {
      // פנייה שהערך כבר הוסר ממנה מאז — לא מוסיפים לה כלום.
      if (!already.has(oppId) && now.some((l) => l.opportunity_id === oppId)) await s.entities.OpportunityValue.create({ opportunity_id: oppId, value_id: u.fromId });
    }
    const failed = [...off.failed, ...on.failed];
    if (failed.length) return fail(await failedText(s, failed));
    return writeHidden(s, u.fromId, u.wasHidden, user);
  },
};
UNDO.show = UNDO.hide;

export async function undoValueChange(service, { changeId }, user) {
  const change = await getSettingChange(service, AREA, changeId);
  if (!change?.undo || !UNDO[change.action]) return fail("השינוי לא נמצא");
  if (change.undone_at) return fail("השינוי הזה כבר הוחזר");
  // איחוד מאוחר יותר הזיז את הקישורים של אותו ערך — קודם מחזירים אותו.
  const newer = (await loadSettingChanges(service, AREA, 200)).filter((c) => c.action === "merge" && !c.undone && c.at > change.created_date);
  const ids = (u) => [u.valueId, u.fromId, u.intoId].filter(Boolean);
  for (const c of newer) {
    const other = await getSettingChange(service, AREA, c.id);
    if (other?.undo && ids(other.undo).some((id) => ids(change.undo).includes(id))) return fail(`קודם צריך להחזיר את השינוי המאוחר יותר: ${c.summary}`);
  }
  const res = await UNDO[change.action](service, change.undo, user).catch((error) => {
    console.error("[values] undo failed", String(error?.message || error));
    return fail("ההחזרה נעצרה באמצע. אפשר לנסות שוב");
  });
  if (res.ok) await markSettingChangeUndone(service, change.id);
  return res;
}
