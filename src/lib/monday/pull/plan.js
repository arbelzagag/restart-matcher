// ── היישור מ-Monday ל-Base44: מה אפשר למשוך, לפי דוח הצל. טהור: לא קורא ולא כותב. ──
// השלמה: פריט שמקושר בעמודת base44, ובו שדות שהדוח קבע להם "יושלם ב-Base44" (ריקים ב-Base44 ומלאים ב-Monday).
// פריט שמותאם בלי קישור לא מושלם, כי אולי זה לא אותו פריט.
// יצירה: פריט שקיים רק ב-Monday ושהדוח קבע לו "תיווצר רשומה ב-Base44", בבורד שההגדרות שלו מאפשרות יצירה.
// שדה שלא בהגדרות (pull/config) לא נמשך, ורק נספר (notPulled).
import { labelOf, valuesOf } from "@/lib/enum-labels";
import { isEmpty } from "@/lib/schema/fields";
import { signature } from "@/lib/monday/push/plan";

const FILL = new Set(["fill_base44", "fill_once"]);
// בחתימה: מה שהדוח ראה בשני הצדדים.
const sigOf = (f) => [f.field, f.monday ?? null, f.base44 ?? null];
const fieldOut = (f) => ({ field: f.field, label: f.label, to: f.monday ?? null });

// lookup (לא חובה): הרשומות ואנשי הקשר שהדוח נבנה מהם. כשהוא ניתן, שורת השלמה שאין בה מה לכתוב
// (למשל תפקיד בפנייה בלי איש קשר מקושר) מסומנת כבר בתצוגה המקדימה ("blocked"), עם הסיבה לכל שדה.
export function pullPlan({ report, target, lookup = null }) {
  const notPulled = new Map();
  const count = (f) => {
    const x = notPulled.get(f.field) || { field: f.field, label: f.label, count: 0 };
    x.count += 1;
    notPulled.set(f.field, x);
  };
  const pulled = (defs) => (f) => {
    if (defs?.[f.field]) return true;
    count(f);
    return false;
  };
  const rows = [];
  let rejectedCreates = 0;
  for (const r of report.rows || []) {
    if (r.kind === "pair") {
      const raw = (r.fields || []).filter((f) => FILL.has(f.action));
      const fields = raw.filter(pulled(target.fields));
      if (!fields.length) continue;
      const row = {
        kind: "fill",
        key: `f:${r.mondayItemId}`,
        itemId: r.mondayItemId,
        recordId: r.base44Id,
        name: r.name,
        fields: fields.map(fieldOut),
        skipped: [],
        status: r.match === "link" ? "ready" : "not_linked",
        sig: signature(["f", r.mondayItemId, r.base44Id, raw.map(sigOf)]),
      };
      const record = lookup?.record(r.base44Id);
      if (record) {
        const { writes, skipped } = fillWrites(row, target, record, lookup.contact(record.requester_contact_id));
        row.skipped = skipped;
        if (!writes.length && row.status === "ready") row.status = "blocked";
      }
      rows.push(row);
    } else if (r.kind === "monday_only") {
      // הדוח קבע שאי אפשר ליצור (חסרים שדות, כפילות, סטטוס) — לא נכלל, ורק נספר.
      if (r.actions?.[0] !== "create_base44") {
        rejectedCreates += 1;
        continue;
      }
      const raw = (r.fields || []).filter((f) => f.action === "create_base44");
      const fields = target.create ? raw.filter(pulled(target.create.fields)) : [];
      const hasName = !!target.create && fields.some((f) => f.field === target.create.name && !isEmpty(f.monday));
      rows.push({
        kind: "create",
        key: `n:${r.mondayItemId}`,
        itemId: r.mondayItemId,
        recordId: null,
        name: r.name,
        fields: fields.map(fieldOut),
        skipped: [],
        status: !target.create ? "create_closed" : hasName ? "ready" : "no_name",
        sig: signature(["n", r.mondayItemId, raw.map(sigOf)]),
      });
    }
  }
  const ready = rows.filter((r) => r.status === "ready");
  return {
    rows,
    summary: {
      fills: ready.filter((r) => r.kind === "fill").length,
      fillFields: ready.filter((r) => r.kind === "fill").reduce((n, r) => n + r.fields.length, 0),
      creates: ready.filter((r) => r.kind === "create").length,
      notLinked: rows.filter((r) => r.status === "not_linked").length,
      createClosed: rows.filter((r) => r.status === "create_closed").length,
      blocked: rows.filter((r) => r.status === "blocked").length,
      rejectedCreates,
      notPulled: [...notPulled.values()],
    },
  };
}

// תווית ב-Monday ← מפתח ב-Base44. רק התאמה אחת בדיוק.
export function enumKeyOf(enumName, label) {
  const keys = valuesOf(enumName).filter((v) => labelOf(enumName, v) === String(label ?? "").trim());
  return keys.length === 1 ? keys[0] : null;
}

// ערך מ-Monday (כפי שהדוח הציג) ← ערך לשדה ב-Base44.
export function pullValue(def, shown) {
  if (isEmpty(shown)) return { skip: "empty" };
  if (def.enumName) {
    const key = enumKeyOf(def.enumName, shown);
    return key ? { value: key } : { skip: "label_unknown" };
  }
  return { value: String(shown).trim() };
}

// השלמה: אילו רשומות מתעדכנות ובאילו שדות. record — הפנייה/הרשומה המלאה; contact — איש הקשר שלה (אם יש).
// לא נכתב לשדה שכבר מלא ב-Base44 (not_empty): היישור רק משלים.
export function fillWrites(row, target, record, contact) {
  const byTarget = new Map();
  const skipped = [];
  const put = (entity, id, field, value) => {
    const k = `${entity}:${id}`;
    if (!byTarget.has(k)) byTarget.set(k, { entity, id, data: {} });
    byTarget.get(k).data[field] = value;
  };
  for (const f of row.fields) {
    const def = target.fields?.[f.field];
    const skip = (reason) => skipped.push({ field: f.field, label: f.label, reason });
    if (!def) {
      skip("not_pulled");
      continue;
    }
    const v = pullValue(def, f.to);
    if (v.skip) {
      skip(v.skip);
      continue;
    }
    if (def.to === "contact") {
      if (isEmpty(record.requester_contact_id)) skip("no_contact");
      else if (!contact) skip("contact_missing");
      else if (!isEmpty(contact[def.field])) skip("not_empty");
      else put("Contact", String(contact.id), def.field, v.value);
      continue;
    }
    if (def.noContact && !isEmpty(record.requester_contact_id)) skip("has_contact");
    else if (!isEmpty(record[def.field])) skip("not_empty");
    else put(target.entity, String(record.id), def.field, v.value);
  }
  return { writes: [...byTarget.values()], skipped };
}

// יצירה: הרשומה החדשה מהשדות שנמשכים ומהערכים הקבועים.
export function createData(row, target) {
  const data = { ...(target.create?.defaults || {}) };
  const skipped = [];
  for (const f of row.fields) {
    const def = target.create?.fields?.[f.field];
    const v = def ? pullValue(def, f.to) : { skip: "not_pulled" };
    if (v.skip) skipped.push({ field: f.field, label: f.label, reason: v.skip });
    else data[def.field] = v.value;
  }
  return { data, skipped };
}

// כל שדה בכתיבה חייב להיות ברשימה של הבורד (pullWritable).
export function assertWritable(writable, entity, data) {
  const allowed = writable[entity];
  const bad = Object.keys(data || {}).filter((k) => !allowed?.has(k));
  if (bad.length) throw Object.assign(new Error(`אסור לכתוב לשדות האלה: ${entity}.${bad.join(", ")}`), { status: 403 });
}
