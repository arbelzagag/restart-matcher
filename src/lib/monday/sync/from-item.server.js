// ── פנייה מפריט ב-Monday ("צור באפליקציה", שלב 2, החלטה 18). ──
// ככלל פניות לא נפתחות ב-Monday. פריט שנפתח שם בכל זאת לא יוצר רשומה לבד: הוא מסומן "לא מקושר"
// (או "ממתין להשלמת פרטים"), ומנהל פותח ממנו פנייה בטופס הרגיל של האפליקציה, מלא מהפריט — כך עוברות אותן בדיקות
// כמו בכל פנייה. בשמירת הפנייה הפריט מקושר אליה (עמודת base44), במקום שהסנכרון ייצור פריט חדש, ומיד אחר כך
// מסונכרן בשני הכיוונים: מה שיש רק ב-Monday נכנס לפנייה, ומה ש-Base44 קובע נכתב לפריט (מספר פנייה, סטטוס סנכרון).
import { MONDAY_LINK } from "@/lib/monday/link/config";
import { linkBase, linkCellEmpty, linkValue } from "@/lib/monday/link/plan";
import { listShadowItemsByIds, writeLinkColumn } from "@/lib/monday/client.server";
import { readItem } from "@/lib/monday/shadow/engine";
import { buildShadowReport, readLabels } from "@/lib/monday/shadow/reports.server";
import { MONDAY_AUTO, MONDAY_CREATE_FROM_ITEM, MONDAY_SYNC_STATUS } from "@/lib/monday/sync/config";
import { reserveItem } from "@/lib/monday/sync/claims.server";
import { assertRunning } from "@/lib/monday/sync/pause.server";
import { syncRecords, syncSetup } from "@/lib/monday/sync/run.server";

const LABEL_TYPES = new Set(["status", "dropdown"]);
const ITEM_ID = /^\d{1,20}$/;
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const errText = (error) => String(error?.message || error).slice(0, 300);
const str = (v) => (v == null ? "" : String(v));

function setupOf(key) {
  if (!MONDAY_CREATE_FROM_ITEM.boards.includes(key)) throw fail("בבורד הזה לא פותחים רשומה מפריט", 403);
  return syncSetup(key);
}

// הפריט עם כל העמודות שהסנכרון קורא, ותוויות העמודות (לתווית מושבתת). null — לא נמצא (נמחק, בארכיון, בבורד אחר).
async function readOne(t, itemId) {
  const cols = [...new Set([...t.spec.fields.map((f) => f.col).filter(Boolean), t.push.linkColumn].map(String))];
  const { items } = await listShadowItemsByIds(t.push.boardId, [itemId], cols);
  const item = items.find((i) => String(i.id) === itemId);
  if (!item) return null;
  const labelCols = t.spec.fields.filter((f) => LABEL_TYPES.has(f.type)).map((f) => f.col);
  const labels = labelCols.length ? await readLabels(t.push.boardId, labelCols, MONDAY_AUTO.structureCacheMs) : new Map();
  return { item, m: readItem(t.spec, item, { labels }) };
}

const valueOf = (m, field) => {
  const v = m.values[field];
  return !v || v.defaulted ? "" : str(v.value).trim();
};

// פריט במכירות ← שדות הטופס "פנייה חדשה". שם הפריט הוא שם הלקוח; "פרטי" ב"סוג גוף" = לקוח פרטי.
function salesForm(m) {
  const category = valueOf(m, "account_category");
  const individual = category === "פרטי";
  const when = valueOf(m, "requested_date");
  const time = when.slice(10).match(/(\d{2}):(\d{2})/);
  const fee = valueOf(m, "quoted_amount");
  return {
    customerType: category ? (individual ? "individual" : "organization") : "",
    orgName: individual ? "" : str(m.name),
    contactName: valueOf(m, "requester_name") || (individual ? str(m.name) : ""),
    // הטלפון כמו שנכתב ב-Monday (הטופס בודק אותו כמו בכל פנייה).
    phone: str(m.values.requester_phone?.shown || "").trim(),
    email: valueOf(m, "requester_email"),
    date: /^\d{4}-\d{2}-\d{2}/.test(when) ? when.slice(0, 10) : "",
    time: time ? `${time[1]}:${time[2]}` : "",
    location: valueOf(m, "requested_address"),
    audience: valueOf(m, "audience_description"),
    notes: valueOf(m, "internal_notes"),
    fee: fee && Number.isFinite(Number(fee)) ? String(Number(fee)) : "",
  };
}
const FORMS = { sales: salesForm };
// פריט ← שדות הטופס. בורד בלי מיפוי — טופס ריק.
export const draftForm = (key, m) => (FORMS[key] ? FORMS[key](m) : {});

// טיוטת טופס מפריט לא מקושר. רק קריאה.
export async function itemDraft(key, itemId) {
  const t = setupOf(key);
  const id = str(itemId);
  if (!ITEM_ID.test(id)) throw fail("מזהה פריט לא תקין");
  const one = await readOne(t, id);
  if (!one) return { ok: false, itemId: id, error: "הפריט לא נמצא ב-Monday (נמחק, בארכיון, או בבורד אחר)" };
  const cell = (one.item.column_values || []).find((c) => c.id === t.push.linkColumn);
  if (!linkCellEmpty(cell)) return { ok: false, itemId: id, name: one.m.name, error: "הפריט כבר מקושר לרשומה ב-Base44" };
  const required = MONDAY_SYNC_STATUS.required?.[key] || [];
  const missing = [!str(one.m.name).trim() && "שם", ...required.filter((f) => !one.m.values[f]?.value).map((f) => t.spec.fields.find((x) => x.field === f)?.label || f)].filter(Boolean);
  return { ok: true, board: key, itemId: id, name: one.m.name, missing, form: draftForm(key, one.m) };
}

// הפריטים הלא מקושרים בבורד, לרשימה "פריטים חדשים מ-Monday": שם, מה חסר, ומה יש בפריט. רק קריאה.
export async function unlinkedItems(service, key) {
  const t = setupOf(key);
  const { report } = await buildShadowReport(service, key, { ttlMs: MONDAY_AUTO.structureCacheMs });
  const required = MONDAY_SYNC_STATUS.required?.[key] || [];
  const labelOf = new Map(t.spec.fields.map((f) => [f.field, f.label]));
  const items = new Map((report.source?.mondayItems || []).map((i) => [String(i.id), i]));
  const rows = [];
  for (const r of report.rows || []) {
    if (r.kind !== "monday_only" && !(r.kind === "pair" && r.match !== "link")) continue;
    const item = items.get(String(r.mondayItemId));
    const cell = item && (item.column_values || []).find((c) => c.id === t.push.linkColumn);
    if (!item || !linkCellEmpty(cell)) continue;
    const m = readItem(t.spec, item, {});
    const missing = [!str(m.name).trim() && "שם", ...required.filter((f) => !m.values[f]?.value).map((f) => labelOf.get(f) || f)].filter(Boolean);
    rows.push({
      itemId: String(r.mondayItemId),
      name: r.name,
      group: r.group || null,
      missing,
      // פריט שמתאים לרשומה קיימת (לפי מפתח) — כנראה כבר יש לו פנייה. מוצג, כדי לא לפתוח פנייה כפולה.
      matchesRecord: r.kind === "pair" ? r.base44Id : r.problems?.some((p) => p.code === "duplicate_of_linked" || p.code === "ambiguous_match") ? "ambiguous" : null,
      fields: (r.fields || []).filter((f) => f.monday).slice(0, 8).map((f) => ({ label: f.label, value: f.monday })),
    });
  }
  return { board: key, boardId: t.push.boardId, truncated: Boolean(report.truncated?.monday || report.truncated?.base44), total: rows.length, items: rows.slice(0, MONDAY_CREATE_FROM_ITEM.listMax) };
}

// אחרי שהרשומה נשמרה: הפריט מקושר אליה (רק אם עמודת base44 שלו עדיין ריקה), ואז סנכרון בשני הכיוונים, בלי יצירה.
// נקרא לפני שהסנכרון בשמירה משתחרר (mondayHold), כדי שהוא ימצא את הפריט מקושר ולא ייצור פריט חדש.
export async function claimItem(service, key, recordId, itemId, origin) {
  const t = setupOf(key);
  const id = str(itemId);
  if (!ITEM_ID.test(id)) return { ok: false, error: "מזהה פריט לא תקין" };
  const base = linkBase(MONDAY_LINK, origin);
  if (!base) return { ok: false, error: "אין כתובת בסיס לקישור" };
  try {
    await assertRunning(service, key);
  } catch (error) {
    return { ok: false, error: errText(error) };
  }
  // נרשם לפני הקישור: סנכרון מקביל של אותה פנייה (למשל משמירת הלקוח) לא ייצור פריט נוסף בזמן הזה.
  const hold = await reserveItem(service, key, recordId, id).catch(() => null);
  const refuse = async (error) => {
    await hold?.release();
    return { ok: false, error };
  };
  try {
    const one = await readOne(t, id);
    if (!one) return refuse("הפריט לא נמצא ב-Monday (נמחק, בארכיון, או בבורד אחר)");
    const cell = (one.item.column_values || []).find((c) => c.id === t.push.linkColumn);
    if (!linkCellEmpty(cell)) return refuse("הפריט כבר מקושר לרשומה אחרת");
    await writeLinkColumn(t.push.boardId, id, t.push.linkColumn, linkValue(base, t.push, str(recordId), MONDAY_LINK.text));
  } catch (error) {
    return refuse(errText(error));
  }
  // הסנכרון הראשון של הזוג, עם השלמה חד-פעמית (fill): מה שיש רק ב-Monday נכנס לרשומה, גם בעמודות חסומות.
  // רק כאן: סנכרון רגיל לא ממלא עמודה חסומה, ולכן כשל מנוסה שוב פעם אחת. כשל כאן לא מבטל את הקישור.
  try {
    const first = () => syncRecords(service, key, [str(recordId)], { pull: true, creates: false, origin, fill: true, linksLater: true });
    const failed = (x) => !x || x.records?.[0]?.status === "failed";
    let res = await first().catch(() => null);
    if (failed(res)) res = await first();
    const r = res.records?.[0] || {};
    return { ok: true, itemId: id, synced: r.status, error: r.status === "failed" ? r.error : null };
  } catch (error) {
    return { ok: true, itemId: id, synced: "failed", error: errText(error) };
  } finally {
    await hold?.finish();
  }
}
