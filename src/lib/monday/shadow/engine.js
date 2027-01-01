// ── כלי פיתוח: דוח צל. מנוע משותף לבורדים: התאמה, השוואת שדות, מה היה נוצר ומה נדחה. ──
// כל בורד מוגדר כ-spec (sales.js, lectures.js, customers.js). המנוע טהור: מקבל נתונים ומחזיר דוח, בלי לכתוב.
//
// כללים (לפי המסמך):
// • Base44 קובע כשיש סתירה ← "יתעדכן ב-Monday".
// • שדה ששני הצדדים עורכים (both), ריק ב-Base44 ומלא ב-Monday ← "יושלם ב-Base44".
// • שדה ש-Base44 קובע (to_monday), ריק ב-Base44 ומלא ב-Monday: בקישור הראשון (link / relink) ← "יושלם ב-Base44 פעם אחת";
//   אחרי שהפריט כבר מקושר ← "יימחק ב-Monday" (Base44 קובע, והסנכרון כותב ערך מפורש).
// • שדה עם keepMonday — ריק ב-Base44 לא נוגע ב-Monday: לא נמחק ולא מושלם.
// • שדה עם enforce (פרטי בנק, 28.12) — Base44 גובר תמיד: ריק ב-Base44 ← "יימחק ב-Monday", גם בקישור הראשון.
// • שדה שעוד לא הוחלט איך מסנכרנים (direction: "undecided") ← רק מוצג.
// • שדה שנכתב רק ביצירת פריט ב-Monday (direction: "create_only", למשל שם הפריט) ← בפריט קיים לא מסונכרן.
// • התאמה חלשה (strong: false, או פונקציה) היא הצעה לקישור, שמישהו צריך לאשר.
// • פריט שכמה פריטים מתאימים לאותה רשומה — אף אחד לא מקושר.
// • פריט שמתאים לכמה רשומות (כפילות ב-Base44) — לא מקושר, ולא נפתחת בשבילו רשומה חדשה.
// • תווית ברירת מחדל בסטטוס (לא נבחרה) היא לא ערך: לא משלימה את Base44.
import { blank, columnsOf, nameKey, recordIdFromLink, sameValue } from "@/lib/monday/shadow/values";

// פעולות שלא משנות כלום בסנכרון.
const QUIET = new Set(["none", "undecided"]);
const countBy = (list, keyOf) => list.reduce((acc, x) => ((acc[keyOf(x)] = (acc[keyOf(x)] || 0) + 1), acc), {});

// פריט מהבורד אחרי קריאה: ערך מנורמל לכל שדה, ובעיות קריאה.
export function readItem(spec, item, ctx) {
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

// מפה לפי מפתח ← כל הרשומות שיש להן אותו מפתח. לרשומה יכולים להיות כמה מפתחות (למשל שם הפנייה ושם הלקוח).
const keyList = (raw) => [...new Set((Array.isArray(raw) ? raw : [raw]).filter(Boolean))];
function keyIndex(records, keysOf) {
  const map = new Map();
  for (const r of records) {
    for (const key of keyList(keysOf(r))) {
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    }
  }
  return map;
}

// התאמה לפי הסדר. מפתח שמופיע אצל כמה רשומות לא משמש להתאמה, אבל נרשם (m.ambiguous):
// פריט כזה לא נפתח כרשומה חדשה, כי כנראה כבר יש לו רשומה (או כמה, כפולות).
function matcher(spec, records, ctx) {
  const byId = new Map(records.map((r) => [String(r.id), r]));
  const builtIn = spec.mondayIdMatch === false ? [] : [{ key: "monday_id", strong: true, item: (m) => m.id, record: (r) => (r.monday_item_id ? String(r.monday_item_id) : null) }];
  const tries = [...builtIn, ...(spec.matchers || [])].map((t) => ({ ...t, map: keyIndex(records, (r) => t.record(r, ctx)) }));
  return (m) => {
    if (m.linkId) {
      const r = byId.get(m.linkId);
      if (r) return { record: r, by: "link", strong: true };
      m.problems.push({ code: "link_missing_record" });
    }
    for (const t of tries) {
      for (const key of keyList(t.item(m, ctx))) {
        const list = t.map.get(key) || [];
        if (list.length === 1) {
          const r = list[0];
          return { record: r, by: t.key, strong: typeof t.strong === "function" ? t.strong(m, r, ctx) : t.strong !== false };
        }
        // מפתח רחב (למשל מייל איש קשר שיש לו כמה פניות) לא מעיד על כפילות: ambiguous: false.
        if (list.length > 1 && t.ambiguous !== false && !m.ambiguous) m.ambiguous = { by: t.key, ids: list.map((r) => String(r.id)) };
      }
    }
    return null;
  };
}

function compareField(f, m, rec, ctx, firstLink = false) {
  if (f.when && !f.when(rec, ctx)) return { skip: true };
  const mv = m.values[f.field] || { value: null, shown: null };
  const bv = f.base44(rec, ctx) || { value: null, shown: null };
  const problems = (bv.problems || []).map((p) => ({ ...p, field: f.field, label: f.label }));
  const same = f.same ? f.same(mv.value, bv.value, rec, ctx) : sameValue(mv.value, bv.value);
  if (same) return { problems };
  // תווית ברירת מחדל (לא נבחרה) היא לא ערך: לא משלימה את Base44, ומול ריק ב-Base44 אין מה לעדכן.
  if (mv.defaulted && blank(bv.value)) return { problems };
  let action = "none";
  if (f.direction === "undecided") action = "undecided";
  else if (f.direction === "create_only") action = "none";
  else if (!blank(bv.value)) action = "update_monday";
  else if (f.keepMonday) action = "none";
  // enforce (פרטי הבנק): Base44 גובר תמיד — ריק ב-Base44 נמחק ב-Monday, גם בקישור הראשון.
  else if (!blank(mv.value)) action = f.direction === "both" ? "fill_base44" : firstLink && !f.enforce ? "fill_once" : "clear_monday";
  else if (!blank(mv.shown)) action = "clear_monday";
  const row = { field: f.field, label: f.label, monday: mv.shown ?? null, base44: bv.shown ?? null, action };
  if (mv.defaulted) row.mondayDefault = true;
  if (action === "update_monday" && bv.write && bv.write !== bv.shown) row.write = bv.write;
  return { row, problems };
}

// זוג מקושר (פריט ↔ רשומה): המצב של כל שדה בשני הצדדים, גם כשהם זהים. משמש את הסנכרון השוטף (sync/plan),
// שצריך לדעת מה היה בשני הצדדים בסנכרון האחרון — לא רק מה שונה עכשיו.
export function pairStates({ spec, item, record, ctx = {} }) {
  const m = readItem(spec, item, ctx);
  const out = [];
  for (const f of spec.fields) {
    if (f.when && !f.when(record, ctx)) continue;
    const mv = m.values[f.field] || { value: null, shown: null };
    const bv = f.base44(record, ctx) || { value: null, shown: null };
    const same = f.same ? f.same(mv.value, bv.value, record, ctx) : sameValue(mv.value, bv.value);
    out.push({ f, same: same || Boolean(mv.defaulted && blank(bv.value)), monday: mv, base44: bv });
  }
  return out;
}

export function runShadow({ spec, items, records, ctx = {} }) {
  const read = items.map((item) => readItem(spec, item, ctx));
  const itemIds = new Set(read.map((m) => m.id));
  const find = matcher(spec, records, ctx);
  const urlOf = (id) => (id ? `/${spec.route}/${id}` : null);

  const candidates = read.map((m) => ({ m, hit: find(m) }));
  const claims = countBy(candidates.filter((c) => c.hit), (c) => String(c.hit.record.id));
  // קישור בעמודת base44 גובר (שלב 2, החלטה 2): כשפריט אחד בדיוק מקושר לרשומה, פריט אחר שמתאים לה רק לפי מפתח
  // (מייל, שם — למשל העתק שהקישור שלו נותק) לא מקושר, ולא שובר את הזוג. כמה פריטים מקושרים לאותה רשומה — התנגשות, כמו קודם.
  const linkClaims = countBy(candidates.filter((c) => c.hit?.by === "link"), (c) => String(c.hit.record.id));
  for (const c of candidates) {
    const id = c.hit ? String(c.hit.record.id) : null;
    if (id && c.hit.by !== "link" && linkClaims[id] === 1) {
      c.m.problems.push({ code: "duplicate_of_linked", base44Id: id });
      c.m.dupOfLinked = id;
      claims[id] -= 1;
      c.hit = null;
    }
  }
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
      const linkAction = spec.linkAction ? spec.linkAction(m, rec, ctx) : String(rec.monday_item_id || "") !== m.id ? (rec.monday_item_id ? "relink" : "link") : null;
      for (const f of spec.fields) {
        const out = compareField(f, m, rec, ctx, Boolean(linkAction));
        if (out.row) fields.push(out.row);
        problems.push(...(out.problems || []));
      }
      const actions = [];
      if (linkAction) actions.push(linkAction);
      if (fields.some((f) => f.action === "update_monday")) actions.push("update_monday");
      if (fields.some((f) => f.action === "fill_base44" || f.action === "fill_once")) actions.push("fill_base44");
      if (!hit.strong) problems.push({ code: "needs_confirmation" });
      rows.push({ ...base, kind: "pair", base44Id: String(rec.id), base44Url: urlOf(rec.id), match: hit.by, confirm: !hit.strong || undefined, actions, fields, problems, changed: fields.some((f) => !QUIET.has(f.action)) });
      continue;
    }
    // רק ב-Monday: נוצרת רשומה ב-Base44 רק אם יש את שדות החובה, אם הסטטוס מאפשר,
    // ואם הפריט לא מתאים לכמה רשומות קיימות (אחרת הייתה נוצרת עוד כפילות).
    const rule = spec.createRule ? spec.createRule(m, ctx) : { missing: [] };
    const create = !rule.missing?.length && !rule.blocked && !m.ambiguous && !m.dupOfLinked;
    const problems = [...base.problems];
    if (m.ambiguous) problems.push({ code: "ambiguous_match", by: m.ambiguous.by, ids: m.ambiguous.ids, urls: m.ambiguous.ids.map(urlOf) });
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
          const takes = create && f.direction === "both" && !blank(v.value) && !v.defaulted;
          const row = { field: f.field, label: f.label, monday: v.shown ?? null, base44: takes ? v.shown : null, action: takes ? "create_base44" : "none" };
          if (v.defaulted) row.mondayDefault = true;
          return row;
        })
        .filter((f) => f.monday !== null || f.base44 !== null),
      problems,
    });
  }

  // רק ב-Base44: רשומה שאמורה להיות בבורד ולא הותאמה — נוצר פריט ב-Monday.
  // רשומה שהיא אחת מכמה שמתאימות לאותו פריט (כפילות) — לא נוצרת, כי הפריט כבר קיים ב-Monday.
  const claimed = new Set(Object.keys(claims));
  const heldBy = new Map(candidates.filter((c) => !c.hit && c.m.ambiguous).flatMap((c) => c.m.ambiguous.ids.map((id) => [id, c.m.id])));
  // createGuard (דוח החריגות, 29.12; החלטה בעמ' 30): רשומה עם אותו מפתח (למשל אותו שם לקוח) כמו רשומה שכבר יש לה פריט
  // נראית כפולה — לא נוצר לה פריט, והיא מוצגת לטיפול. רק במפתחות שבהגדרות הבורד.
  const guards = (spec.matchers || []).filter((t) => (spec.createGuard || []).includes(t.key));
  const recById = new Map(records.map((r) => [String(r.id), r]));
  const pairedKeys = guards.map((t) => {
    const map = new Map();
    for (const pid of new Set([...used, ...claimed])) for (const k of keyList(recById.get(pid) ? t.record(recById.get(pid), ctx) : null)) if (!map.has(k)) map.set(k, pid);
    return map;
  });
  // כמה רשומות בלי פריט עם אותו מפתח: נוצר פריט רק לראשונה שנוצרה ב-Base44, והשאר נראות כפולות שלה.
  const waiting = guards.length
    ? records
        .filter((r) => !used.has(String(r.id)) && !claimed.has(String(r.id)) && (!spec.onBoard || spec.onBoard(r, ctx)))
        .sort((a, b) => String(a.created_date || "").localeCompare(String(b.created_date || "")) || String(a.id).localeCompare(String(b.id)))
    : [];
  const firstKeys = guards.map((t) => {
    const map = new Map();
    for (const r of waiting) for (const k of keyList(t.record(r, ctx))) if (!map.has(k)) map.set(k, String(r.id));
    return map;
  });
  const dupOf = (rec) => {
    const own = String(rec.id);
    for (let i = 0; i < guards.length; i++) {
      for (const k of keyList(guards[i].record(rec, ctx))) {
        if (pairedKeys[i].has(k) && pairedKeys[i].get(k) !== own) return pairedKeys[i].get(k);
        if (firstKeys[i].has(k) && firstKeys[i].get(k) !== own) return firstKeys[i].get(k);
      }
    }
    return null;
  };
  for (const rec of records) {
    const id = String(rec.id);
    if (used.has(id) || claimed.has(id) || (spec.onBoard && !spec.onBoard(rec, ctx))) continue;
    const dup = guards.length ? dupOf(rec) : null;
    const held = heldBy.get(id) || (dup ? "duplicate" : null);
    const problems = heldBy.get(id) ? [{ code: "ambiguous_record", mondayItemId: heldBy.get(id) }] : dup ? [{ code: "duplicate_record", base44Id: dup }] : [];
    if (spec.mondayIdMatch !== false && rec.monday_item_id && !itemIds.has(String(rec.monday_item_id))) problems.push({ code: "previous_copy" });
    const fields = [];
    for (const f of spec.fields) {
      if (f.when && !f.when(rec, ctx)) continue;
      const bv = f.base44(rec, ctx) || {};
      for (const p of bv.problems || []) problems.push({ ...p, field: f.field, label: f.label });
      // רק שדה שיש בו ערך לכתוב (write או value). ערך שמוצג בלבד (למשל סוג לקוח בלי קטגוריה) לא נכתב, ולכן לא מופיע.
      if (blank(bv.write ?? bv.value)) continue;
      fields.push({ field: f.field, label: f.label, monday: bv.write ?? bv.shown ?? null, base44: bv.shown ?? null, action: f.direction === "undecided" ? "undecided" : "create_monday" });
    }
    rows.push({ kind: "base44_only", mondayItemId: null, base44Id: id, base44Url: urlOf(id), group: null, name: spec.nameOf(rec) || "(בלי שם)", match: null, actions: [held ? "hold_create" : "create_monday"], fields, problems });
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
      mondayOnlyAmbiguous: mondayOnly.filter((r) => r.problems.some((p) => p.code === "ambiguous_match")).length,
      base44Only: rows.filter((r) => r.kind === "base44_only").length,
      base44OnlyHeld: rows.filter((r) => r.kind === "base44_only" && r.actions[0] === "hold_create").length,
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
