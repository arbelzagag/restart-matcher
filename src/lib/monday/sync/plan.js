// ── חלק 4, סנכרון שוטף: מה עובר לאן, בזוגות המקושרים. טהור: לא קורא ולא כותב. ──
// לכל שדה ששונה בין הצדדים:
//   Base44 קובע (to_monday)  — נדחף ל-Monday, כמו בחלק 2. ריק ב-Base44 — לא נוגעים (חלק 3 משלים).
//   שני הצדדים (both)        — לפי הזיכרון: השתנה רק ב-Monday ← נמשך ל-Base44; השתנה רק ב-Base44 ← נדחף ל-Monday;
//                               השתנה בשניהם ← מוחזק. בלי זיכרון: רק ממלאים צד ריק, ושדה מלא ושונה מוחזק.
//   התרוקן בצד אחד           — מוחזק (מחיקה לא עוברת בשלב הזה).
// הזיכרון: לכל זוג, טביעה של הערך בכל צד כשהיו זהים בסנכרון האחרון. טביעה בלבד, בלי הערכים.
import { pairStates } from "@/lib/monday/shadow/engine";
import { blank } from "@/lib/monday/shadow/values";
import { signature } from "@/lib/monday/push/plan";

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
export function encodeMemory(memory, fields) {
  const p = {};
  for (const [itemId, { r, f }] of memory) p[itemId] = [r, fields.map((k) => (f[k] ? pad(f[k][0]) + pad(f[k][1]) : EMPTY)).join("")];
  return JSON.stringify({ v: 1, k: fields, p });
}

export const bothFields = (spec) => spec.fields.filter((f) => f.direction === "both").map((f) => f.field);

// ערך מ-Monday ← ערך לשדה ב-Base44, לפי הגדרת המשיכה (sync/config).
export function syncPullValue(def, value) {
  if (blank(value)) return { skip: "empty" };
  if (def.labels) {
    const list = Array.isArray(value) ? value : [value];
    if (list.length !== 1) return { skip: "label_unknown" };
    const key = def.labels[String(list[0]).trim()];
    return key ? { value: key } : { skip: "label_unknown" };
  }
  if (Array.isArray(value) || (typeof value === "object" && value !== null)) return { skip: "unsupported" };
  return { value: typeof value === "string" ? value.trim() : value };
}

const shownOf = (side) => side.shown ?? (blank(side.value) ? null : String(side.value));

// התוכנית. report: דוח הצל (לזוגות המקושרים); items/records: המקור שהדוח נבנה ממנו; memory: Map מ-decodeMemory, או null אם אין זיכרון זמין.
export function syncPlan({ spec, target, report, items, records, ctx = {}, memory }) {
  const itemById = new Map((items || []).map((i) => [String(i.id), i]));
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
    for (const s of list) {
      if (s.same) continue;
      const f = s.f;
      const mBlank = blank(s.monday.value);
      const bBlank = blank(s.base44.value);
      const out = { field: f.field, label: f.label, monday: shownOf(s.monday), base44: shownOf(s.base44) };
      const toMonday = () => (f.push === false ? hold.push({ ...out, reason: "not_pushed" }) : push.push(out));
      const toBase44 = () => {
        const def = target.pull?.[f.field];
        const v = def ? syncPullValue(def, s.monday.value) : { skip: "not_pullable" };
        if (v.skip) hold.push({ ...out, reason: v.skip });
        else pull.push({ ...out, value: v.value, to: def.field });
      };
      if (f.direction === "create_only") continue;
      if (f.direction === "undecided") {
        hold.push({ ...out, reason: "undecided" });
        continue;
      }
      if (f.direction === "to_monday") {
        if (!bBlank) toMonday();
        else if (!f.keepMonday) hold.push({ ...out, reason: "base44_empty" });
        continue;
      }
      // שני הצדדים עורכים.
      const snap = known?.[f.field];
      if (!snap) {
        if (bBlank) toBase44();
        else if (mBlank) toMonday();
        else hold.push({ ...out, reason: memory ? "no_memory" : "memory_unavailable" });
        continue;
      }
      const mChanged = fingerprint(s.monday.value) !== snap[0];
      const bChanged = fingerprint(s.base44.value) !== snap[1];
      if (mChanged && bChanged) hold.push({ ...out, reason: "both_changed" });
      else if (mChanged) mBlank ? hold.push({ ...out, reason: "monday_cleared" }) : toBase44();
      else if (bChanged) bBlank ? hold.push({ ...out, reason: "base44_cleared" }) : toMonday();
      else hold.push({ ...out, reason: "no_memory" });
    }
    if (!push.length && !pull.length && !hold.length) continue;
    const row = { key: `s:${r.mondayItemId}`, itemId: r.mondayItemId, recordId: r.base44Id, name: r.name, push, pull, hold };
    row.sig = signature([row.itemId, row.recordId, push, pull.map(({ field, value }) => [field, value]), hold.map(({ field, reason }) => [field, reason])]);
    rows.push(row);
  }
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
      notLinked,
    },
  };
}

// הזיכרון החדש, מהמצב שנקרא עכשיו: לכל זוג מקושר, לכל שדה ששני הצדדים עורכים — אם הצדדים זהים, הטביעות שלהם.
// שדה שעדיין שונה (מוחזק) שומר את הטביעה הקודמת, כדי שההחזקה תישאר עד שמחליטים.
export function nextMemory({ spec, states, previous }) {
  const fields = new Set(bothFields(spec));
  const out = new Map();
  for (const [itemId, { recordId, list }] of states) {
    const old = previous?.get(itemId);
    const keep = old && old.r === recordId ? old.f : {};
    const f = {};
    for (const s of list) {
      if (!fields.has(s.f.field)) continue;
      if (s.same) f[s.f.field] = [fingerprint(s.monday.value), fingerprint(s.base44.value)];
      else if (keep[s.f.field]) f[s.f.field] = keep[s.f.field];
    }
    out.set(itemId, { r: recordId, f });
  }
  return out;
}
