// ── כתיבת תוויות ל-Monday לפי שם התווית. ──
// טהור: מקבל את הגדרת העמודה (label-columns.js), את התוויות שלה כפי שנקראו מהמבנה ב-Monday,
// ואת הנתונים מ-Base44, ומחזיר מה ייכתב. לא קורא ולא כותב בעצמו.
// התוויות: { active, inactive } — קבוצות של שמות תוויות פעילות ומושבתות (כמו שמחזיר labelSets בדוח הצל).

const key = (s) => String(s ?? "").trim().replace(/\s+/g, " ").toLowerCase();

// שמות מ-Base44 ← השמות שייכתבו, בכתיב של Monday. הסנכרון לא יוצר תוויות, ולכן שם בלי תווית פעילה לא נכתב:
// missing — אין ב-Monday תווית בשם הזה; inactive — יש, אבל היא מושבתת.
export function resolveLabels(names, labels) {
  const active = new Map([...(labels?.active || [])].map((n) => [key(n), n]));
  const inactive = new Map([...(labels?.inactive || [])].map((n) => [key(n), n]));
  const out = { names: [], missing: [], inactive: [] };
  const seen = new Set();
  for (const raw of names || []) {
    const k = key(raw);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    if (active.has(k)) out.names.push(active.get(k));
    else if (inactive.has(k)) out.inactive.push(inactive.get(k));
    else out.missing.push(String(raw).trim());
  }
  return out;
}

// הערך שנשלח לעמודה. Monday מקבל תוויות לפי שם: dropdown — { labels: [...] }, status — { label }.
// בלי שמות ← null: אין תווית לכתוב, והכותב מחליט אם לנקות את העמודה.
export function labelColumnValue(type, names) {
  if (!names?.length) return null;
  if (type === "dropdown") return { labels: names };
  if (type === "status") return { label: names[0] };
  throw new Error(`סוג עמודה שלא נתמך בכתיבת תוויות: ${type}`);
}

// מזהה רשומה ב-Base44 ← שמות התוויות שלה, לפי הגדרת העמודה: משדה ברשומה עצמה (base44.field),
// או דרך טבלת קישור (base44.link). rows: { [entity]: [...] }.
export function base44LabelIndex(def, rows, records = []) {
  const src = def.base44;
  const out = new Map();
  const add = (id, name) => {
    if (!String(name ?? "").trim()) return;
    if (!out.has(id)) out.set(id, []);
    out.get(id).push(String(name).trim());
  };
  if (src.field) {
    for (const r of records) for (const v of [r[src.field]].flat()) add(String(r.id), v);
    return out;
  }
  const byId = new Map((rows[src.entity] || []).map((r) => [String(r.id), r]));
  for (const l of rows[src.link.entity] || []) {
    const value = byId.get(String(l[src.link.valueField]));
    if (value) add(String(l[src.link.recordField]), value[src.nameField]);
  }
  return out;
}

// מה ייכתב לעמודה של פריט אחד, ומה לא ייכתב ולמה.
export function labelWrite(def, names, labels) {
  const r = resolveLabels(names, labels);
  return { column: def.column, value: labelColumnValue(def.type, r.names), names: r.names, missing: r.missing, inactive: r.inactive };
}
