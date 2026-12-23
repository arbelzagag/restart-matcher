// ── כלי פיתוח: דוח צל לבורדים שבבעלות Monday (תשלומים, גבייה) ולבורד שבצד (משובים). קריאה בלבד. ──
// בבורדים האלה לא נוצר כלום ב-Base44, והסנכרון לא כותב בהם (המסמך: "תשלומים, גבייה, משובים — לא נוצר כלום").
// מה שהדוח בודק: לאיזה פריט בבורד אחר כל פריט מקושר, והאם לפריט הזה יש רשומה ב-Base44.
// במראה (עמודה שמציגה ערך מבורד אחר): מה הוא מציג היום, ומה יציג אחרי שבורד המקור יתעדכן לפי Base44.
//
// כל שדה הוא אחד מאלה (kind):
// • "monday" — עמודה של Monday. הסנכרון לא נוגע בה. ב-Base44 אפשר להציג ערך מקביל לבדיקה בלבד.
// • "mirror" — מראה מבורד אחר. ערך שונה ב-Base44 ← "ישתנה במראה" (כשבורד המקור יתעדכן לפי Base44).
// • "info" — השוואה לבדיקה בלבד. ערך שונה מסומן, אבל הסנכרון לא עושה איתו כלום.
import { STRUCTURE_BOARDS, STRUCTURE_BOARD_IDS } from "@/lib/monday/structure-boards";
import { blank, columnsOf, nameKey, parseJson, readRelation, sameValue } from "@/lib/monday/shadow/values";

const countBy = (list, keyOf) => list.reduce((acc, x) => ((acc[keyOf(x)] = (acc[keyOf(x)] || 0) + 1), acc), {});
const boardName = (id) => STRUCTURE_BOARDS.find((b) => b.id === String(id))?.name || String(id);

// זוגות שהותאמו בדוח של בורד אחר ← לפי מזהה הפריט ב-Monday: הרשומה ב-Base44, ואם צריך אישור.
// פריט שכמה פריטים מתאימים לאותה רשומה (conflict) נשמר עם conflict, בלי רשומה.
export function pairInfo(report) {
  const map = new Map();
  for (const r of report?.rows || []) {
    if (r.kind === "pair") map.set(r.mondayItemId, { base44Id: r.base44Id, match: r.match, confirm: !!r.confirm });
    if (r.kind === "conflict") map.set(r.mondayItemId, { conflict: true });
  }
  return map;
}

// בדיקות מבנה: עמודת קישור שמצביעה על בורד שאינו test_sync, ומראה שמציג עמודה שלא קיימת בבורד המקור.
// columnsByBoard: מפה ← מזהה בורד ← עמודות (מקריאת המבנה). מחזיר גם את המראות השבורים, לפי מזהה עמודה.
export function structureChecks(boardId, columnsByBoard) {
  const columns = columnsByBoard.get(String(boardId)) || [];
  const checks = [];
  const brokenMirrors = new Set();
  for (const c of columns) {
    if (c.archived) continue;
    const s = parseJson(c.settings_str) || {};
    if (c.type === "board_relation") {
      const outside = (s.boardIds || []).map(String).filter((id) => !STRUCTURE_BOARD_IDS.includes(id));
      if (outside.length) {
        checks.push({ code: "relation_outside_test", col: c.id, text: `עמודת הקישור "${c.title}" מקושרת לבורד שאינו test_sync (${outside.join(", ")}). הדוח לא קורא אותה.` });
      }
    }
    if (c.type === "mirror" || c.type === "lookup") {
      for (const [linkedBoard, shownCols] of Object.entries(s.displayed_linked_columns || {})) {
        const source = columnsByBoard.get(String(linkedBoard));
        if (!source) continue;
        const ids = new Set(source.filter((x) => !x.archived).map((x) => x.id));
        const missing = (shownCols || []).filter((id) => !ids.has(id));
        if (missing.length) {
          brokenMirrors.add(c.id);
          checks.push({ code: "mirror_broken", col: c.id, text: `המראה "${c.title}" מציג עמודה שלא קיימת בבורד ${boardName(linkedBoard)} (${missing.join(", ")}), ולכן הוא ריק ולא יתעדכן.` });
        }
      }
    }
  }
  return { checks, brokenMirrors };
}

function readLinks(spec, m, ctx) {
  const links = [];
  const problems = [];
  for (const l of spec.links || []) {
    const rel = readRelation(m.cols[l.col]);
    if (!rel.ids.length) {
      if (l.required !== false) problems.push({ code: "no_link", label: l.label });
      continue;
    }
    const pairs = l.pairs(ctx);
    rel.ids.forEach((itemId, i) => {
      const p = pairs.get(itemId);
      const base44Id = p?.base44Id || null;
      links.push({
        key: l.key,
        label: l.label,
        mondayBoardId: l.board,
        mondayItemId: itemId,
        mondayName: rel.names[i] || null,
        base44Id,
        base44Url: base44Id ? `/${l.route}/${base44Id}` : null,
        base44Name: base44Id ? l.recordName(base44Id, ctx) || null : null,
        match: p?.match || null,
        ...(p?.confirm ? { confirm: true } : {}),
      });
      if (p?.conflict) problems.push({ code: "link_conflict", label: l.label, mondayItemId: itemId, mondayBoardId: l.board });
      else if (!base44Id) problems.push({ code: "link_unmatched", label: l.label, mondayItemId: itemId, mondayBoardId: l.board });
      else if (p.confirm) problems.push({ code: "link_needs_confirmation", label: l.label, mondayItemId: itemId, mondayBoardId: l.board });
    });
    if (l.single && rel.ids.length > 1) problems.push({ code: "many_links", label: l.label });
  }
  // בורד בלי עמודת קישור (משובים): הצעה לקישור לפי ערכים בפריט.
  if (spec.suggest) {
    const s = spec.suggest(m, ctx);
    if (s?.link) links.push({ ...s.link, confirm: true });
    problems.push(...(s?.problems || []));
  }
  return { links, problems };
}

function compareField(f, m, ctx, row) {
  const mv = f.read(m, ctx) || { value: null, shown: null };
  const problems = (mv.problems || []).map((p) => ({ ...p, field: f.field, label: f.label }));
  const bv = f.base44 ? f.base44(m, ctx, row) || { value: null, shown: null } : null;
  const out = { field: f.field, label: f.label, monday: mv.shown ?? null, base44: bv?.shown ?? null };
  if (f.kind === "monday") return { row: { ...out, action: "monday_owned" }, problems };
  if (f.kind === "mirror" && ctx.brokenMirrors?.has(f.mirror)) return { row: { ...out, action: "mirror_broken" }, problems };
  // אין רשומה להשוות אליה. בפריט בלי שום קישור הבעיה כבר מסומנת בפריט, ולכן השדה רק מוצג.
  if (!bv || bv.unresolved) return { row: { ...out, action: row.links.length ? "unresolved" : "none" }, problems };
  const same = f.same ? f.same(mv.value, bv.value) : sameValue(mv.value, bv.value);
  if (same) return { row: { ...out, action: "none" }, problems };
  // keepMonday (פרטי בנק): ריק ב-Base44 לא מוחק את המקור ב-Monday, ולכן גם המראה לא משתנה.
  if (f.keepMonday && blank(bv.value)) return { row: { ...out, action: "none" }, problems };
  return { row: { ...out, action: f.kind === "mirror" ? "via_link" : "info" }, problems };
}

export function runLinked({ spec, items, ctx = {} }) {
  const rows = items.map((item) => {
    const m = { id: String(item.id), name: nameKey(item.name) || null, group: item.group?.title || null, cols: columnsOf(item) };
    const { links, problems } = readLinks(spec, m, ctx);
    const row = { kind: "linked", mondayItemId: m.id, group: m.group, name: m.name || "(בלי שם)", links, actions: [spec.owner || "monday_owned"], fields: [], problems };
    for (const f of spec.fields) {
      const out = compareField(f, m, ctx, row);
      row.fields.push(out.row);
      row.problems.push(...out.problems);
    }
    row.fields = row.fields.filter((f) => f.monday !== null || f.base44 !== null);
    // changed: מראה שישתנה. flagged: בעיה בפריט (קישור חסר או לא מותאם). infoDiff: ערך ששונה מ-Base44, לבדיקה בלבד.
    // מראה שבור לא מסמן את הפריט: הוא בעיה של הבורד, ומופיע בבדיקות הכלליות.
    row.changed = row.fields.some((f) => f.action === "via_link");
    row.flagged = row.problems.length > 0;
    row.infoDiff = row.fields.some((f) => f.action === "info");
    return row;
  });
  const withLinks = rows.filter((r) => r.links.length);
  return {
    mode: "linked",
    notes: spec.notes || null,
    checks: ctx.checks || [],
    summary: {
      mondayItems: rows.length,
      linked: withLinks.filter((r) => r.links.every((l) => l.base44Id)).length,
      linkedConfirm: withLinks.filter((r) => r.links.every((l) => l.base44Id) && r.links.some((l) => l.confirm)).length,
      unresolved: withLinks.filter((r) => r.links.some((l) => !l.base44Id)).length,
      noLink: rows.filter((r) => !r.links.length).length,
      viaLink: rows.filter((r) => r.changed).length,
      flagged: rows.filter((r) => r.flagged).length,
      infoDiff: rows.filter((r) => r.infoDiff).length,
      byMatch: countBy(rows.flatMap((r) => r.links.filter((l) => l.match)), (l) => l.match),
      problems: countBy(rows.flatMap((r) => r.problems), (p) => p.code),
    },
    rows,
  };
}

// רשומות ב-Base44 של הפריטים המקושרים (רק כשכולם הותאמו). אחרת — unresolved.
export function linkedRecords(row, key, byId) {
  const links = row.links.filter((l) => l.key === key);
  if (!links.length || links.some((l) => !l.base44Id)) return null;
  return links.map((l) => byId.get(String(l.base44Id))).filter(Boolean);
}

// ערך של עמודה בפריטים המקושרים, כפי שהוא היום בבורד המקור (זה מה שהמראה מציג).
export function sourceValues(m, relationCol, sourceItems, read) {
  const ids = readRelation(m.cols[relationCol]).ids;
  return ids.map((id) => sourceItems.get(id)).filter(Boolean).map((item) => read(columnsOf(item)));
}

export const joinShown = (list) => {
  const parts = list.filter((v) => !blank(v));
  return parts.length ? parts.join(", ") : null;
};
