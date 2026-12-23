// ── כלי פיתוח: דוח צל. מנוע משותף לבורדים: התאמה, השוואת שדות, מה היה נוצר ומה נדחה. ──
// כל בורד מוגדר כ-spec (sales.js, lectures.js, customers.js). המנוע טהור: מקבל נתונים ומחזיר דוח, בלי לכתוב.
//
// כללים (לפי המסמך):
// • Base44 קובע כשיש סתירה ← "יתעדכן ב-Monday".
// • שדה ששני הצדדים עורכים (both), ריק ב-Base44 ומלא ב-Monday ← "יושלם ב-Base44".
// • שדה ש-Base44 קובע (to_monday), ריק ב-Base44 ומלא ב-Monday ← "יימחק ב-Monday" (Base44 קובע, והסנכרון כותב ערך מפורש).
// • שדה שעוד לא הוחלט איך מסנכרנים (direction: "undecided") ← רק מוצג.
// • התאמה חלשה (strong: false, או פונקציה) היא הצעה לקישור, שמישהו צריך לאשר.
// • פריט שכמה פריטים מתאימים לאותה רשומה — אף אחד לא מקושר.
import { blank, columnsOf, nameKey, recordIdFromLink, sameValue } from "@/lib/monday/shadow/values";

// פעולות שלא משנות כלום בסנכרון.
const QUIET = new Set(["none", "undecided"]);
const countBy = (list, keyOf) => list.reduce((acc, x) => ((acc[keyOf(x)] = (acc[keyOf(x)] || 0) + 1), acc), {});

// פריט מהבורד אחרי קריאה: ערך מנורמל לכל שדה, ובעיות קריאה.
function readItem(spec, item, ctx) {
  const cols = columnsOf(item);
  const m = { id: String(item.id), name: nameKey(item.name) || null, group: item.group?.title || null, cols, problems: [] };
  m.linkId = spec.linkColumn ? recordIdFromLink(cols[spec.linkColumn], spec.route) : null;
  m.values = {};
  for (const f of spec.fields) {
    const v = f.read(m, ctx) || { value: null, shown: null };
    m.values[f.field] = v;
    for (const p of v.problems || []) m.problems.push({ ...p, field: f.field, label: f.label });
  }
  return m;
}

// מפה לפי מפתח. מפתח שמופיע אצל שתי רשומות לא משמש להתאמה (null).
function uniqueIndex(records, keyOf) {
  const map = new Map();
  for (const r of records) {
    const key = keyOf(r);
    if (key) map.set(key, map.has(key) ? null : r);
  }
  return map;
}

function matcher(spec, records, ctx) {
  const byId = new Map(records.map((r) => [String(r.id), r]));
  const builtIn = spec.mondayIdMatch === false ? [] : [{ key: "monday_id", strong: true, item: (m) => m.id, record: (r) => (r.monday_item_id ? String(r.monday_item_id) : null) }];
  const tries = [...builtIn, ...(spec.matchers || [])].map((t) => ({ ...t, map: uniqueIndex(records, (r) => t.record(r, ctx)) }));
  return (m) => {
    if (m.linkId) {
      const r = byId.get(m.linkId);
      if (r) return { record: r, by: "link", strong: true };
      m.problems.push({ code: "link_missing_record" });
    }
    for (const t of tries) {
      const key = t.item(m, ctx);
      const r = key ? t.map.get(key) : null;
      if (r) return { record: r, by: t.key, strong: typeof t.strong === "function" ? t.strong(m, r, ctx) : t.strong !== false };
    }
    return null;
  };
}

function compareField(f, m, rec, ctx) {
  if (f.when && !f.when(rec, ctx)) return { skip: true };
  const mv = m.values[f.field] || { value: null, shown: null };
  const bv = f.base44(rec, ctx) || { value: null, shown: null };
  const problems = (bv.problems || []).map((p) => ({ ...p, field: f.field, label: f.label }));
  const same = f.same ? f.same(mv.value, bv.value, rec, ctx) : sameValue(mv.value, bv.value);
  if (same) return { problems };
  let action = "none";
  if (f.direction === "undecided") action = "undecided";
  else if (!blank(bv.value)) action = "update_monday";
  else if (!blank(mv.value)) action = f.direction === "both" ? "fill_base44" : "clear_monday";
  else if (!blank(mv.shown)) action = "clear_monday";
  const row = { field: f.field, label: f.label, monday: mv.shown ?? null, base44: bv.shown ?? null, action };
  if (mv.defaulted) row.mondayDefault = true;
  if (action === "update_monday" && bv.write) row.write = bv.write;
  return { row, problems };
}

export function runShadow({ spec, items, records, ctx = {} }) {
  const read = items.map((item) => readItem(spec, item, ctx));
  const itemIds = new Set(read.map((m) => m.id));
  const find = matcher(spec, records, ctx);
  const urlOf = (id) => (id ? `/${spec.route}/${id}` : null);

  const candidates = read.map((m) => ({ m, hit: find(m) }));
  const claims = countBy(candidates.filter((c) => c.hit), (c) => String(c.hit.record.id));
  const used = new Set();
  const rows = [];

  for (const { m, hit } of candidates) {
    const base = { mondayItemId: m.id, group: m.group, name: m.name || "(בלי שם)", problems: [...m.problems] };
    if (hit && claims[String(hit.record.id)] > 1) {
      const id = String(hit.record.id);
      rows.push({ ...base, kind: "conflict", base44Id: id, base44Url: urlOf(id), match: hit.by, actions: [], fields: [], problems: [...base.problems, { code: "duplicate_match" }] });
      continue;
    }
    if (hit) {
      const rec = hit.record;
      used.add(String(rec.id));
      const fields = [];
      const problems = [...base.problems];
      for (const f of spec.fields) {
        const out = compareField(f, m, rec, ctx);
        if (out.row) fields.push(out.row);
        problems.push(...(out.problems || []));
      }
      const actions = [];
      const linkAction = spec.linkAction ? spec.linkAction(m, rec, ctx) : String(rec.monday_item_id || "") !== m.id ? (rec.monday_item_id ? "relink" : "link") : null;
      if (linkAction) actions.push(linkAction);
      for (const a of ["update_monday", "fill_base44"]) if (fields.some((f) => f.action === a)) actions.push(a);
      if (!hit.strong) problems.push({ code: "needs_confirmation" });
      rows.push({ ...base, kind: "pair", base44Id: String(rec.id), base44Url: urlOf(rec.id), match: hit.by, confirm: !hit.strong || undefined, actions, fields, problems, changed: fields.some((f) => !QUIET.has(f.action)) });
      continue;
    }
    // רק ב-Monday: נוצרת רשומה ב-Base44 רק אם יש את שדות החובה, ואם הסטטוס מאפשר.
    const rule = spec.createRule ? spec.createRule(m, ctx) : { missing: [] };
    const create = !rule.missing?.length && !rule.blocked;
    const problems = [...base.problems];
    if (rule.missing?.length) problems.push({ code: "missing_required", fields: rule.missing });
    if (rule.blocked) problems.push({ code: rule.blocked });
    const hint = spec.hint ? spec.hint(m, records, ctx) : null;
    if (hint) problems.push(hint);
    rows.push({
      ...base,
      kind: "monday_only",
      base44Id: null,
      base44Url: null,
      match: null,
      actions: [create ? "create_base44" : "reject_create"],
      fields: spec.fields
        .map((f) => {
          const v = m.values[f.field] || {};
          // נכנס לרשומה החדשה רק שדה ששני הצדדים עורכים. שדה ש-Base44 קובע לא נלקח מ-Monday.
          const takes = create && f.direction === "both" && !blank(v.value);
          const row = { field: f.field, label: f.label, monday: v.shown ?? null, base44: takes ? v.shown : null, action: takes ? "create_base44" : "none" };
          if (v.defaulted) row.mondayDefault = true;
          return row;
        })
        .filter((f) => f.monday !== null || f.base44 !== null),
      problems,
    });
  }

  // רק ב-Base44: רשומה שאמורה להיות בבורד ולא הותאמה — נוצר פריט ב-Monday.
  const claimed = new Set(Object.keys(claims));
  for (const rec of records) {
    const id = String(rec.id);
    if (used.has(id) || claimed.has(id) || (spec.onBoard && !spec.onBoard(rec, ctx))) continue;
    const problems = [];
    if (spec.mondayIdMatch !== false && rec.monday_item_id && !itemIds.has(String(rec.monday_item_id))) problems.push({ code: "previous_copy" });
    const fields = [];
    for (const f of spec.fields) {
      if (f.when && !f.when(rec, ctx)) continue;
      const bv = f.base44(rec, ctx) || {};
      for (const p of bv.problems || []) problems.push({ ...p, field: f.field, label: f.label });
      if (blank(bv.value) && !bv.shown) continue;
      fields.push({ field: f.field, label: f.label, monday: bv.write ?? bv.shown ?? null, base44: bv.shown ?? null, action: f.direction === "undecided" ? "undecided" : "create_monday" });
    }
    rows.push({ kind: "base44_only", mondayItemId: null, base44Id: id, base44Url: urlOf(id), group: null, name: spec.nameOf(rec) || "(בלי שם)", match: null, actions: ["create_monday"], fields, problems });
  }

  const pairs = rows.filter((r) => r.kind === "pair");
  const mondayOnly = rows.filter((r) => r.kind === "monday_only");
  return {
    notes: spec.notes || null,
    summary: {
      mondayItems: read.length,
      base44Records: records.length,
      base44OnBoard: spec.onBoard ? records.filter((r) => spec.onBoard(r, ctx)).length : records.length,
      matched: pairs.length,
      matchedSame: pairs.filter((r) => !r.changed).length,
      matchedChanged: pairs.filter((r) => r.changed).length,
      needsConfirmation: pairs.filter((r) => r.confirm).length,
      mondayOnly: mondayOnly.length,
      mondayOnlyCreatable: mondayOnly.filter((r) => r.actions[0] === "create_base44").length,
      mondayOnlyRejected: mondayOnly.filter((r) => r.actions[0] === "reject_create").length,
      base44Only: rows.filter((r) => r.kind === "base44_only").length,
      conflicts: rows.filter((r) => r.kind === "conflict").length,
      previousCopyLinks: spec.mondayIdMatch === false ? 0 : records.filter((r) => r.monday_item_id && !itemIds.has(String(r.monday_item_id))).length,
      byMatch: countBy(pairs, (r) => r.match),
      problems: countBy(rows.flatMap((r) => r.problems), (p) => p.code),
    },
    rows,
  };
}

// מזהה פריט ← מזהה רשומה, לפי הזוגות שהותאמו (לשימוש בקישורים בין בורדים).
export const pairMap = (report) => new Map(report.rows.filter((r) => r.kind === "pair").map((r) => [r.mondayItemId, r.base44Id]));
export const reversePairMap = (report) => new Map(report.rows.filter((r) => r.kind === "pair").map((r) => [r.base44Id, r.mondayItemId]));
