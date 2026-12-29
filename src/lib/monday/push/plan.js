// ── הדחיפה מ-Base44 ל-Monday: מה אפשר לדחוף, לפי דוח הצל. טהור: לא קורא ולא כותב. ──
// עדכון: פריט שמקושר בעמודת base44, ובו שדות שהדוח קבע להם "יתעדכן ב-Monday". רק הם נכתבים.
// פריט שמותאם בלי קישור (הצעה, או לפני הקישור הראשוני) לא מעודכן, כי אולי זה לא אותו פריט.
// יצירה: רשומה שקיימת רק ב-Base44 ושהדוח קבע לה "ייווצר ב-Monday". רשומה שמוחזקת בגלל כפילות לא נוצרת.
// "יימחק ב-Monday" ו"יושלם ב-Base44" לא נכללים בשלב הזה: לא מוחקים ב-Monday ולא כותבים ל-Base44.
// שדה שה-spec מסמן push: false לא נכלל, ורק נספר (notPushed).

// חתימה קצרה של מה שייכתב, כדי לזהות שינוי בין התצוגה המקדימה לכתיבה.
export function signature(parts) {
  const text = JSON.stringify(parts);
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h.toString(16).padStart(8, "0");
}

const fieldOut = (f) => ({ field: f.field, label: f.label, from: f.monday ?? null, to: f.write ?? f.base44 ?? null });
// בחתימה: כל מה שהדוח ראה בשני הצדדים, ולא רק מה שייכתב.
const sigOf = (f) => [f.field, f.monday ?? null, f.base44 ?? null, f.write ?? null];

export function pushPlan({ report, spec = null }) {
  const off = new Map((spec?.fields || []).filter((f) => f.push === false).map((f) => [f.field, { field: f.field, label: f.label, note: f.pushNote || null, count: 0 }]));
  // שדות הדוח שנכללים בדחיפה. השאר נספרים.
  const pushable = (list, action) =>
    (list || []).filter((f) => {
      if (f.action !== action) return false;
      if (!off.has(f.field)) return true;
      off.get(f.field).count += 1;
      return false;
    });
  const rows = [];
  for (const r of report.rows || []) {
    if (r.kind === "pair") {
      const raw = pushable(r.fields, "update_monday");
      if (!raw.length) continue;
      const fields = raw.map(fieldOut);
      const linked = r.match === "link";
      rows.push({
        kind: "update",
        key: `u:${r.mondayItemId}`,
        itemId: r.mondayItemId,
        recordId: r.base44Id,
        name: r.name,
        fields,
        status: linked ? "ready" : "not_linked",
        sig: signature(["u", r.mondayItemId, r.base44Id, raw.map(sigOf)]),
      });
    } else if (r.kind === "base44_only") {
      const raw = pushable(r.fields, "create_monday");
      const fields = raw.map((f) => ({ field: f.field, label: f.label, from: null, to: f.monday ?? f.base44 ?? null }));
      const held = r.actions?.[0] !== "create_monday";
      rows.push({
        kind: "create",
        key: `c:${r.base44Id}`,
        itemId: null,
        recordId: r.base44Id,
        name: r.name,
        fields,
        status: held ? "held" : "ready",
        sig: signature(["c", r.base44Id, raw.map(sigOf)]),
      });
    }
  }
  const ready = rows.filter((r) => r.status === "ready");
  const pairs = (report.rows || []).filter((r) => r.kind === "pair");
  return {
    rows,
    summary: {
      updates: ready.filter((r) => r.kind === "update").length,
      updateFields: ready.filter((r) => r.kind === "update").reduce((n, r) => n + r.fields.length, 0),
      creates: ready.filter((r) => r.kind === "create").length,
      notLinked: rows.filter((r) => r.status === "not_linked").length,
      held: rows.filter((r) => r.status === "held").length,
      // לא נדחפים בשלב הזה, רק נספרים.
      clearMonday: pairs.reduce((n, r) => n + (r.fields || []).filter((f) => f.action === "clear_monday").length, 0),
      conflicts: (report.rows || []).filter((r) => r.kind === "conflict").length,
      notPushed: [...off.values()].filter((f) => f.count > 0),
    },
  };
}

// הבקשה מול תוכנית שנבנתה עכשיו: כל שורה שנבחרה חייבת להיות מוכנה, ועם אותה חתימה כמו בתצוגה המקדימה.
export function checkPush(plan, picks) {
  const byKey = new Map(plan.rows.map((r) => [r.key, r]));
  const seen = new Set();
  const accepted = [];
  const rejected = [];
  for (const p of picks || []) {
    const row = byKey.get(p.key);
    if (seen.has(p.key)) rejected.push({ key: p.key, reason: "duplicate" });
    else if (!row) rejected.push({ key: p.key, reason: "not_in_plan" });
    else if (row.status !== "ready") rejected.push({ key: p.key, reason: row.status });
    else if (row.sig !== p.sig) rejected.push({ key: p.key, reason: "changed" });
    else accepted.push(row);
    seen.add(p.key);
  }
  return { accepted, rejected };
}
