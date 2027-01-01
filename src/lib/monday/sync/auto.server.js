// ── סנכרון בשמירה: כל שמירה בממשק (מצב app) שמשנה שדה שהסנכרון קורא מעדכנת את Monday, לפי כללי הסנכרון השוטף. ──
// רק Base44 → Monday: מה שהשתנה ב-Base44 נדחף, ורשומה חדשה מקבלת פריט. מה ש-Monday שינה נמשך בכפתור (ובהמשך בריצה המתוזמנת).
// הסנכרון רץ ברקע (waitUntil) אחרי השמירה, כך שהשמירה לא מחכה ל-Monday. שמירות של אותה פעולה מסונכרנות יחד (debounceMs).
// כל השמירות בתהליך עוברות בתור אחד, אחת אחרי השנייה, כדי ששני סנכרונים של אותה רשומה לא ירוצו במקביל (ולא ייווצר פריט כפול).
// כשל לא מבטל את השמירה: הוא נשמר בשורת הזיכרון של הרשומה, מוצג ליד הכפתור, והכפתור מנסה שוב.
// שמירה במצב ייבוא (כולל משיכה מ-Monday) לא מגיעה לכאן, ולכן אין לולאה.
import { waitUntil } from "base44:runtime";
import { MONDAY_AUTO } from "@/lib/monday/sync/config";
import { BANK_TEXT } from "@/lib/monday/sync/bank-text";
import { SYNC_READ_FIELDS } from "@/lib/monday/shadow/reports.server";
import { openItemStore, saveItemError } from "@/lib/monday/sync/items.server";
import { syncRecords } from "@/lib/monday/sync/run.server";
import { steadyService } from "@/lib/monday/sync/steady.server";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errText = (error) => String(error?.message || error).slice(0, 300);

// השדות שמשפיעים על Monday, לכל ישות. פרטי הבנק של מרצה נכתבים לעמודה אחת (bank-text).
const BANK_FIELDS = BANK_TEXT.parts.flatMap((p) => [p.field, p.detail]).filter(Boolean);
export const WATCHED = {
  Lecturer: [...SYNC_READ_FIELDS.Lecturer, ...BANK_FIELDS],
  Account: SYNC_READ_FIELDS.Account,
  Contact: SYNC_READ_FIELDS.Contact,
  // שיוך איש קשר ללקוח: "לקוח" בבורד אנשי הקשר, ואיש הקשר המועדף בבורד הלקוחות.
  ContactAccount: ["contact_id", "account_id", "contact_account_status"],
  Opportunity: SYNC_READ_FIELDS.Opportunity,
  OpportunityValue: ["opportunity_id", "value_id"],
  // משוב (31.12) נשמר מהטופס הציבורי ולא דרך saveRecord, ולכן הטופס שולח את האירוע בעצמו (feedbackEvent).
  LectureFeedback: SYNC_READ_FIELDS.LectureFeedback,
};
// משוב שהלקוח שלח ← אירוע לתור.
export const feedbackEvent = (f) => ({ entity: "LectureFeedback", id: String(f.id), record: { id: String(f.id), opportunity_id: f.opportunity_id }, before: {}, isCreate: false, touched: ["submitted_at"] });
// שינוי בפנייה שמשנה את "לקוח משלם" בבורד הלקוחות (החלטה 6).
const PAYING_FIELDS = ["account_id", "sales_status", "is_volunteer", "no_client_charge"];
// שינוי בפנייה שמשנה את "לקוח" או "מרצה" במשוב שלה.
const FEEDBACK_FIELDS = ["account_id", "assigned_lecturer_id"];

// שמירה ← אירוע לתור, או null כשאין שדה שמשפיע על Monday. רק נתונים (לא פונקציות), כי האירוע מטופל אחרי השמירה.
export function saveEvent({ entity, record, before = {}, isCreate = false, changed, deleted = false }) {
  const fields = WATCHED[entity];
  if (!fields || !record?.id) return null;
  const touched = deleted || isCreate ? fields.filter((f) => f !== "id") : fields.filter((f) => f !== "id" && changed(f));
  if (!touched.length) return null;
  return { entity, id: String(record.id), record: { ...record }, before: { ...(before || {}) }, isCreate, touched };
}

// אירועים ← הרשומות לסנכרן בכל בורד: Map(בורד ← Set(מזהים)). לקוח ואיש קשר משפיעים גם על הפניות שלהם.
// איש קשר משפיע גם על הלקוחות שלו (איש הקשר המועדף נגזר מהשיוך — ראו contact-links), ושיוך — על שניהם.
export async function targetsOf(service, events, config = MONDAY_AUTO) {
  const out = new Map();
  const add = (key, id) => id && (out.get(key) || out.set(key, new Set()).get(key)).add(String(id));
  const find = async (entity, query) => rowsOf(await service.entities[entity].filter(query, { limit: config.fanOutMax }));
  for (const e of events) {
    const r = e.record;
    if (e.entity === "Lecturer") add("lecturers", e.id);
    else if (e.entity === "Account") {
      add("customers", e.id);
      for (const o of await find("Opportunity", { account_id: e.id })) ["sales", "lectures"].forEach((k) => add(k, o.id));
    } else if (e.entity === "Contact") {
      add("contacts", e.id);
      for (const a of await find("Account", { primary_contact_id: e.id })) add("customers", a.id);
      for (const l of await find("ContactAccount", { contact_id: e.id, contact_account_status: "current" })) add("customers", l.account_id);
      for (const o of await find("Opportunity", { requester_contact_id: e.id })) ["sales", "lectures"].forEach((k) => add(k, o.id));
    } else if (e.entity === "ContactAccount") {
      for (const x of [r, e.before || {}]) {
        add("contacts", x.contact_id);
        add("customers", x.account_id);
      }
    } else if (e.entity === "Opportunity") {
      add("sales", e.id);
      add("lectures", e.id);
      if (e.touched.some((f) => PAYING_FIELDS.includes(f))) {
        add("customers", r.account_id);
        if (e.before?.account_id && e.before.account_id !== r.account_id) add("customers", e.before.account_id);
      }
      // רק להרצאה שהתקיימה יש משוב, ולכן בשמירות אחרות אין קריאה נוספת.
      if (config.onSave.feedback && r.operational_status === "completed" && e.touched.some((f) => FEEDBACK_FIELDS.includes(f))) {
        for (const f of await find("LectureFeedback", { opportunity_id: e.id })) if (f.submitted_at) add("feedback", f.id);
      }
    } else if (e.entity === "OpportunityValue") add("sales", r.opportunity_id);
    else if (e.entity === "LectureFeedback") add("feedback", e.id);
  }
  return out;
}

// כשל לפני שהסנכרון הספיק לרשום שגיאה לכל רשומה (למשל Monday לא זמין): נרשם לכל הרשומות של הבורד.
async function recordFailure(service, key, ids, error) {
  const store = await openItemStore(service, key, { recordIds: ids }).catch(() => null);
  if (!store) return;
  for (const id of ids) await saveItemError(service, store, { recordId: id, error: errText(error) });
}

// אירועים ← סנכרון לפי סדר הבורדים. מחזיר את התוצאות לכל בורד.
// relinkAfterCreate: נוצר פריט בבורד ← הבורדים שכבר רצו ומקשרים אליו מסונכרנים שוב (בלי יצירה), לאותן רשומות.
// onBoard: נקרא לפני כל בורד (סימן חיים לתור).
export async function runEvents(service0, events, config = MONDAY_AUTO, { onBoard = null } = {}) {
  const service = steadyService(service0);
  const targets = await targetsOf(service, events, config);
  const cache = new Map();
  const results = [];
  const done = new Set();
  // בורדים שקישור בהם לא נכתב, כי הפריט המקושר עוד לא היה קיים.
  const missing = new Set();
  // בורד שמסונכרן שוב אחרי בורד אחר שבתור (relinkAfterCreate): קישור שחסר בריצה הראשונה עוד לא בעיה.
  const linksLater = (key) => Object.entries(config.relinkAfterCreate || {}).some(([src, backs]) => backs.includes(key) && targets.get(src)?.size && config.onSave[src] && !done.has(src));
  const runBoard = async (key, ids, creates) => {
    onBoard?.();
    try {
      const res = await syncRecords(service, key, ids, { pull: false, creates, cache, linksLater: linksLater(key) });
      results.push(res);
      return res;
    } catch (error) {
      results.push({ board: key, error: errText(error), records: ids.map((id) => ({ recordId: id, status: "failed", error: errText(error) })) });
      await recordFailure(service, key, ids, error);
      return null;
    }
  };
  for (const key of config.order) {
    const ids = [...(targets.get(key) || [])];
    if (!ids.length || !config.onSave[key]) continue;
    const res = await runBoard(key, ids, config.createsOnSave);
    done.add(key);
    if (res?.records?.some((r) => r.missingLink)) missing.add(key);
    // createdElsewhere / missing: הפריט נוצר בסנכרון אחר במקביל (בקשה אחרת של אותו טופס) — גם אז משלימים את הקישור.
    const createdNow = res?.records?.some((r) => r.status === "created" || r.createdElsewhere);
    for (const back of config.relinkAfterCreate?.[key] || []) {
      if (!createdNow && !missing.has(back)) continue;
      const again = [...(targets.get(back) || [])];
      if (again.length && done.has(back) && config.onSave[back]) await runBoard(back, again, false);
    }
  }
  return results;
}

// כפתור סנכרון: מה שנמשך ל-Base44 — גם לבורדים האחרים של אותן רשומות (כמו בריצה המתוזמנת). רק Base44 → Monday, בלי יצירה.
// יותר מ-propagateMax שינויים: לא מועבר עכשיו (skipped). הסנכרון הבא של כל בורד ישלים, כי Base44 השתנה מאז הזיכרון.
export async function propagateWrites(service, writes, config = MONDAY_AUTO) {
  const out = { propagated: 0, skipped: 0, errors: [] };
  if (!writes?.length) return out;
  if (writes.length > (config.propagateMax ?? 50)) return { ...out, skipped: writes.length };
  const evs = writes.map((w) => ({ entity: w.entity, id: w.id, record: { ...(w.record || {}), id: w.id }, before: {}, isCreate: false, touched: w.fields }));
  try {
    const res = await runEvents(service, evs, { ...config, createsOnSave: false });
    out.propagated = res.reduce((n, r) => n + (r.records || []).filter((x) => x.status === "synced").length, 0);
    out.errors = res.filter((r) => r.error).map((r) => `${r.board}: ${r.error}`);
  } catch (error) {
    out.errors = [errText(error)];
  }
  return out;
}

// התור: אחד לכל תהליך. service: הלקוח (service role) של השמירה האחרונה בתור.
// batch: האירועים שמסונכרנים עכשיו. beat: מתי התחיל הבורד האחרון. turn: מספר הריצה הנוכחית.
// השרת יכול לקטוע ריצה ברקע באמצע, והיא לא מסתיימת אף פעם. בלי beat, התור היה מחכה לה לתמיד, וכל השמירות
// הבאות באותו תהליך לא היו מסונכרנות. אחרי stuckMs בלי התקדמות — השמירה הבאה פותחת ריצה חדשה, עם מה שנקטע.
const Q = { events: [], batch: [], service: null, running: null, beat: 0, turn: 0 };
const stuck = (config) => Date.now() - Q.beat > config.stuckMs;
function kick(config) {
  if (Q.running && !stuck(config)) return Q.running;
  // מה שנקטע נכנס שוב, פעם אחת בלבד: אירוע שקטע שתי ריצות לא יעצור גם את הבאות (הריצה המתוזמנת תשלים אותו).
  if (Q.running) Q.events.unshift(...Q.batch.filter((e) => !e.again).map((e) => ({ ...e, again: true })));
  const turn = ++Q.turn;
  const mine = () => Q.turn === turn;
  const beat = () => {
    if (mine()) Q.beat = Date.now();
  };
  Q.batch = [];
  beat();
  Q.running = (async () => {
    try {
      await sleep(config.debounceMs);
      while (mine() && Q.events.length) {
        // אותה רשומה כמה פעמים בתור — מסונכרנת פעם אחת (המצב העדכני נקרא מהמסד).
        Q.batch = Q.events.splice(0);
        beat();
        await runEvents(Q.service, Q.batch, config, { onBoard: beat }).catch(() => null);
      }
    } finally {
      // ריצה שהוחלפה (הייתה תקועה וחזרה) לא נוגעת בתור של הריצה החדשה.
      if (mine()) {
        Q.running = null;
        Q.batch = [];
        if (Q.events.length) kick(config);
      }
    }
  })();
  return Q.running;
}

// נקרא מ-saveRecord אחרי שמירה במצב app. ברקע: מחזיר null מיד. בלי רקע: מחכה, ומחזיר הודעה אם הסנכרון נכשל.
export async function queueMondaySync(service, event, config = MONDAY_AUTO) {
  // אירוע אחד, או כמה יחד (למשל כל השמירות של טופס אחד).
  const events = (Array.isArray(event) ? event : [event]).filter(Boolean);
  if (!events.length || !service) return null;
  if (!Object.values(config.onSave).some(Boolean)) return null;
  if (!config.background) {
    const results = await runEvents(service, events, config).catch((error) => [{ error: errText(error), records: [] }]);
    const failed = results.flatMap((r) => (r.records || []).filter((x) => x.status === "failed").map((x) => x.error || r.error)).filter(Boolean);
    if (results.some((r) => r.error && !r.records?.length)) failed.push(results.find((r) => r.error).error);
    return failed.length ? `נשמר, אבל העדכון ב-Monday נכשל: ${failed[0]}` : null;
  }
  Q.events.push(...events);
  Q.service = steadyService(service);
  const running = kick(config);
  try {
    waitUntil(running);
  } catch {
    // בלי waitUntil (למשל מחוץ לבקשה): התור ממשיך כל עוד התהליך חי.
  }
  return null;
}
