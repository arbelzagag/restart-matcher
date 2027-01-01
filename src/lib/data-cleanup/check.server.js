// ── בדיקה לפני מחיקה, בצד השרת: קריאה בלבד. משמשת גם את הבדיקה וגם את המחיקה (שבודקת שוב רגע לפני). ──
import { DELETABLE, REFERENCES, referenceReport } from "@/lib/data-cleanup/references";
import { boardPlace } from "@/lib/data-cleanup/board-place";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const LIMIT = 2000;

// E: service.entities. מחזיר את הדוח, ואת הרשומות המלאות שנמצאו (לגיבוי לפני מחיקה; לא נשלחות בבדיקה).
export async function runCheck(E, ids) {
  const truncated = [];
  const read = async (entity, query, key) => {
    const rows = rowsOf(await E[entity].filter(query, { limit: LIMIT }));
    if (rows.length >= LIMIT) truncated.push(key);
    return rows;
  };

  // הרשומות מהרשימה.
  const types = Object.keys(DELETABLE);
  const foundLists = await Promise.all(types.map((t) => read(t, { id: { $in: ids } }, t)));
  const raw = new Map();
  types.forEach((t, i) => foundLists[i].forEach((r) => raw.set(String(r.id), { entity: t, record: r })));
  const found = Object.fromEntries(
    types.map((t, i) => [t, foundLists[i].map((r) => ({ id: r.id, [DELETABLE[t].nameField]: r[DELETABLE[t].nameField] ?? null, created_date: r.created_date ?? null }))])
  );

  // הרשומות שמצביעות עליהן: רק מזהה ושדה ההפניה.
  const refDefs = Object.values(REFERENCES).flat();
  const refLists = await Promise.all(refDefs.map((ref) => read(ref.entity, { [ref.field]: { $in: ids } }, `${ref.entity}.${ref.field}`)));
  const refRows = Object.fromEntries(refDefs.map((ref, i) => [`${ref.entity}.${ref.field}`, refLists[i].map((r) => ({ id: r.id, [ref.field]: r[ref.field] }))]));

  // איפה כל פנייה מופיעה בלוח הראשי: לפי השלב, ולפי שם הלקוח שלה (מסנן התצוגה).
  const opps = foundLists[types.indexOf("Opportunity")] || [];
  const accountIds = [...new Set(opps.map((o) => o.account_id).filter(Boolean))];
  const accounts = accountIds.length ? await read("Account", { id: { $in: accountIds } }, "Account (לוח ראשי)") : [];
  const orgOf = new Map(accounts.map((a) => [String(a.id), a.account_name]));
  const places = new Map(opps.map((o) => [String(o.id), boardPlace(o, orgOf.get(String(o.account_id)))]));

  const report = referenceReport({ ids, found, refRows });
  report.rows = report.rows.map((r) => (places.has(r.id) ? { ...r, board: places.get(r.id) } : r));
  return { report, raw, truncated };
}
