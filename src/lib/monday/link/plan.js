// ── שלב הקישור הראשוני: מה ייכתב. טהור — מקבל את דוח הצל ומחזיר תוכנית, בלי לכתוב. ──
// זוג שהדוח מצא (פריט ← רשומה) מוצע לקישור רק כשעמודת base44 בפריט ריקה. ערך קיים לא נדרס.
// ודאי = התאמה לפי מפתח ייחודי (למשל מייל במרצים). הצעה = צריך לאשר ידנית.
import { blank, columnsOf, parseJson } from "@/lib/monday/shadow/values";

// ריקה = אין בתא לא כתובת ולא טקסט.
export function linkCellEmpty(cv) {
  const v = parseJson(cv?.value);
  return blank(cv?.text) && blank(v?.url) && blank(v?.text);
}

const shown = (v) => (blank(v) ? null : String(v));

export function linkPlan({ report, items, records, target }) {
  const itemById = new Map((items || []).map((i) => [String(i.id), i]));
  const recById = new Map((records || []).map((r) => [String(r.id), r]));
  const rows = [];
  for (const r of report.rows || []) {
    if (r.kind !== "pair") continue;
    const item = itemById.get(r.mondayItemId);
    const rec = recById.get(r.base44Id);
    const row = {
      itemId: r.mondayItemId,
      itemName: shown(item?.name) || r.name,
      recordId: r.base44Id,
      recordName: shown(rec?.[target.nameField]),
      recordDetail: shown(rec?.[target.detailField]),
      match: r.match,
      certain: !r.confirm,
    };
    if (r.match === "link") rows.push({ ...row, status: "linked" });
    else if (!item || !linkCellEmpty(columnsOf(item)[target.column])) rows.push({ ...row, status: "blocked", reason: "cell_filled" });
    else rows.push({ ...row, status: "ready" });
  }
  const s = report.summary || {};
  const ready = rows.filter((r) => r.status === "ready");
  return {
    rows,
    summary: {
      linked: rows.filter((r) => r.status === "linked").length,
      ready: ready.length,
      readyCertain: ready.filter((r) => r.certain).length,
      readySuggested: ready.filter((r) => !r.certain).length,
      blocked: rows.filter((r) => r.status === "blocked").length,
      conflicts: s.conflicts || 0,
      mondayOnly: s.mondayOnly || 0,
      base44Only: s.base44Only || 0,
    },
  };
}

// בדיקת הבקשה מול תוכנית שנבנתה מחדש רגע לפני הכתיבה. אם משהו השתנה מאז התצוגה המקדימה — לא נכתב כלום.
export function checkRequest(plan, pairs) {
  const byItem = new Map(plan.rows.map((r) => [r.itemId, r]));
  const seenItems = new Set();
  const seenRecords = new Set();
  const accepted = [];
  const rejected = [];
  for (const p of pairs) {
    const row = byItem.get(p.itemId);
    let reason = null;
    if (seenItems.has(p.itemId) || seenRecords.has(p.recordId)) reason = "duplicate";
    else if (!row) reason = "not_a_pair";
    else if (row.recordId !== p.recordId) reason = "pair_changed";
    else if (row.status !== "ready") reason = row.status;
    seenItems.add(p.itemId);
    seenRecords.add(p.recordId);
    if (reason) rejected.push({ ...p, reason });
    else accepted.push(row);
  }
  return { accepted, rejected };
}

// כתובת הבסיס: מההגדרה, או מהעמוד שממנו לוחצים. רק https, בלי נתיב.
export function linkBase(config, origin) {
  const raw = config.baseUrl || origin;
  let url;
  try {
    url = new URL(String(raw ?? ""));
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || (url.pathname !== "/" && url.pathname !== "")) return null;
  return url.origin;
}

export const linkValue = (base, target, recordId, text) => ({ url: `${base}/${target.route}/${recordId}`, text });
