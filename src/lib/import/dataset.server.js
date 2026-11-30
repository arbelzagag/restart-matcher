// ייבוא חד־פעמי של 10 קובצי הדמו: ישויות ריקות → בדיקה יבשה מלאה → שמירה → ביטול בכשל → אימות קישורים.
// כללי שלמות בלבד (mode "import"), דרך saveRecord. מיפוי id ישן → חדש נשמר בזיכרון בלבד.
import { SPECS } from "@/lib/schema/specs";
import { isEmpty } from "@/lib/schema/fields";
import { saveRecord } from "@/lib/schema/writer.server";
import { parseCsv } from "@/lib/import/csv";

export const ORDER = [
  ["Value", 34], ["Account", 74], ["Contact", 60], ["ContactAccount", 60], ["Lecturer", 20],
  ["LecturerTopic", 48], ["LecturerContent", 13], ["Opportunity", 128], ["OpportunityValue", 166], ["AvailabilityCheck", 130],
];
const SKIP = new Set(["id", "created_date", "updated_date", "created_by_id", "created_by", "is_sample"]);
export const DEFERRED = { Account: "primary_contact_id" };
// טבלאות קישור בלי עמודת id: מפתח לפי מספר שורה (אף ישות לא מצביעה עליהן).
export const keyOf = (row, line) => ("id" in row ? row.id.trim() : `#${line}`);
const BATCH = 8;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
export const reasonOf = (errors) => Object.entries(errors).map(([f, m]) => `${f}: ${m}`).join("; ");

// המרת ערכי הקובץ לפי סוג השדה. ערך שלא ניתן להמיר נשאר כמו שהוא — כללי השלמות ידווחו עליו.
export function convert(entity, row) {
  const spec = SPECS[entity];
  const out = {};
  for (const [key, raw] of Object.entries(row)) {
    if (SKIP.has(key)) continue;
    const v = raw.trim();
    const t = spec[key]?.t;
    if (v === "") out[key] = null;
    else if (t === "bool" && /^(true|false)$/i.test(v)) out[key] = v.toLowerCase() === "true";
    else if ((t === "int" || t === "number") && !isNaN(Number(v))) out[key] = Number(v);
    else if (t === "strings") { try { out[key] = JSON.parse(v); } catch { out[key] = v; } }
    else out[key] = v;
  }
  return out;
}

// מסד בזיכרון לבדיקה היבשה: הרשומות "נשמרות" לפי ה-id המקורי.
function memoryDb() {
  const store = Object.fromEntries(ORDER.map(([e]) => [e, new Map()]));
  const match = (rec, q) => Object.entries(q).every(([k, v]) => rec[k] === v);
  const db = {
    store,
    async get(entity, id) { return store[entity]?.get(id) || null; },
    async find(entity, query, limit = 50) { return [...(store[entity]?.values() || [])].filter((r) => match(r, query)).slice(0, limit); },
  };
  return db;
}

export async function withRetry(fn) {
  for (let attempt = 1; ; attempt++) {
    try { return await fn(); } catch (e) {
      const transient = !e?.status || e.status === 429 || e.status >= 500;
      if (!transient || attempt >= 5) throw e;
      await sleep(1000 * 2 ** (attempt - 1));
    }
  }
}

export async function countExisting(service) {
  const counts = {};
  for (const [entity] of ORDER) counts[entity] = await service.entities[entity].count({});
  return counts;
}

export function readFiles(files) {
  const parsed = {}, errors = [];
  for (const [entity, expected] of ORDER) {
    const { rows } = parseCsv(files[entity] || "");
    if (rows.length !== expected) errors.push({ file: entity, line: null, id: null, reason: `צפויות ${expected} שורות, נמצאו ${rows.length}` });
    parsed[entity] = rows;
  }
  return { parsed, errors };
}

// שלב 1: כל השורות בכל הקבצים, בלי כתיבה. אוסף את כל הכשלים.
export async function dryRun(service, parsed) {
  const db = memoryDb();
  const failures = [];
  const check = async (entity, line, id, data, recId) => {
    const res = await saveRecord({ service, entity, id: recId, data, mode: "import", db, dryRun: true });
    if (!res.ok) failures.push({ file: entity, line, id, reason: reasonOf(res.errors) });
    return res;
  };
  for (const [entity] of ORDER) {
    for (const { line, row } of parsed[entity]) {
      const id = keyOf(row, line);
      if (!id) { failures.push({ file: entity, line, id: null, reason: "חסר id" }); continue; }
      if (db.store[entity].has(id)) { failures.push({ file: entity, line, id, reason: "id כפול בקובץ" }); continue; }
      const data = convert(entity, row);
      if (DEFERRED[entity]) delete data[DEFERRED[entity]];
      const res = await check(entity, line, id, data);
      if (res.ok) db.store[entity].set(id, { ...res.record, id });
    }
    if (entity === "Contact") {
      for (const { line, row } of parsed.Account) {
        const id = row.id?.trim();
        const contact = row.primary_contact_id?.trim();
        if (!contact || !db.store.Account.has(id)) continue;
        const res = await check("Account", line, id, { primary_contact_id: contact }, id);
        if (res.ok) db.store.Account.set(id, { ...res.record, id });
      }
    }
  }
  return failures;
}

export function translate(entity, data, idMap) {
  const out = { ...data };
  for (const [field, fs] of Object.entries(SPECS[entity])) {
    if (fs.ref && !isEmpty(out[field])) out[field] = idMap[fs.ref]?.get(out[field]) ?? out[field];
  }
  return out;
}

// שלב 2: שמירה אמיתית. בכשל — מחזיר את פרטי השורה, והקורא מבטל.
async function write(service, parsed, idMap, created) {
  let n = 0;
  const save = async (entity, line, origId, data, id) => {
    if (++n % 20 === 0) await sleep(300);
    let res;
    try {
      res = await withRetry(() => saveRecord({ service, entity, id, data: translate(entity, data, idMap), mode: "import" }));
    } catch (e) {
      return { file: entity, line, id: origId, reason: e?.message || String(e) };
    }
    if (!res.ok) return { file: entity, line, id: origId, reason: reasonOf(res.errors) };
    if (!id) { idMap[entity].set(origId, res.record.id); created.push([entity, res.record.id]); }
    return null;
  };
  // אצוות קטנות במקביל בתוך כל ישות; הישויות עצמן לפי הסדר, כך שהקישורים כבר ממופים.
  for (const [entity] of ORDER) {
    const rows = parsed[entity];
    for (let i = 0; i < rows.length; i += BATCH) {
      const results = await Promise.all(rows.slice(i, i + BATCH).map(({ line, row }) => {
        const data = convert(entity, row);
        if (DEFERRED[entity]) delete data[DEFERRED[entity]];
        return save(entity, line, keyOf(row, line), data);
      }));
      const failure = results.find(Boolean);
      if (failure) return failure;
    }
    if (entity === "Contact") {
      for (const { line, row } of parsed.Account) {
        const contact = row.primary_contact_id?.trim();
        if (!contact) continue;
        const failure = await save("Account", line, row.id.trim(), { primary_contact_id: contact }, idMap.Account.get(row.id.trim()));
        if (failure) return failure;
      }
    }
  }
  return null;
}

async function rollback(service, created) {
  const remaining = [];
  for (const [entity, id] of [...created].reverse()) {
    try { await withRetry(() => service.entities[entity].delete(id)); } catch (e) { remaining.push({ entity, id, reason: e?.message || String(e) }); }
  }
  return { remaining, counts_after: await countExisting(service) };
}

export async function verifyLinks(service) {
  const all = {};
  for (const [entity] of ORDER) all[entity] = rowsOf(await service.entities[entity].filter({}, { limit: 1000 }));
  const ids = Object.fromEntries(Object.entries(all).map(([e, rows]) => [e, new Set(rows.map((r) => r.id))]));
  const broken = [];
  for (const [entity, rows] of Object.entries(all)) {
    for (const [field, fs] of Object.entries(SPECS[entity])) {
      if (!fs.ref || !ids[fs.ref]) continue;
      for (const r of rows) if (!isEmpty(r[field]) && !ids[fs.ref].has(r[field])) broken.push({ entity, id: r.id, field, value: r[field] });
    }
  }
  return { ok: broken.length === 0, broken };
}

export async function importDataset({ service, files }) {
  const existing = await countExisting(service);
  if (Object.values(existing).some((c) => c > 0)) return { status: "stopped_not_empty", existing };

  const { parsed, errors } = readFiles(files);
  if (errors.length) return { status: "stopped_file_errors", failures: errors };

  const failures = await dryRun(service, parsed);
  if (failures.length) return { status: "dry_run_failed", failures };

  const idMap = Object.fromEntries(ORDER.map(([e]) => [e, new Map()]));
  const created = [];
  const failure = await write(service, parsed, idMap, created);
  if (failure) {
    const undo = await rollback(service, created);
    return { status: undo.remaining.length ? "rollback_failed" : "rolled_back", failure, ...undo };
  }

  const summary = ORDER.map(([entity]) => ({
    entity, rows_in_file: parsed[entity].length, created: idMap[entity].size, failed: 0,
  }));
  return {
    status: "imported",
    summary,
    links: await verifyLinks(service),
    timestamps: "created_date ו-updated_date נקבעים על ידי Base44 ולא נשמרו מהקובץ",
  };
}