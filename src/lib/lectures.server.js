// שאילתות מסך ״הרצאות״ בשרת: טווח תאריכים ליומן (חודש), ועמוד ברשימות ״התקיימו״ ו״לא יצאו לפועל״.
// כל שאילתה מחזירה רק את מה שמוצג — חודש אחד או עמוד אחד, ושמות הלקוחות שלהם — ולכן אין תלות במגבלת 500
// של נתוני הלוח הראשי, והמסך לא מכביד גם כשהמאגר גדל. אין כאן כתיבה: קריאה בלבד.
//
// מהי הרצאה: פנייה שאושרה ושובץ לה מרצה. מועד ההרצאה הוא confirmed_datetime — שדה חובה בכל מצבי ההרצאה
// (process.server.js: assigned / completed / not_held), ולכן המיון והסינון לפי תאריך נעשים עליו.
import { PAID, isClosedRecord, isFreeRecord } from "@/lib/client-paid";
import { labelOf } from "@/lib/enum-labels";
import { CLOSE_GROUPS, LOSS_REASONS } from "@/lib/close-reasons";
import { returnedMap } from "@/lib/returned.server";
import { SCOPE_ENABLED, SHOWN_ORGS, SHOWN_FROM } from "@/lib/display-scope";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const datePart = (dt) => (dt ? String(dt).slice(0, 10) : "");
const timePart = (dt) => (dt ? String(dt).slice(11, 16) : "");
const dayOf = (o) => datePart(o.confirmed_datetime) || datePart(o.completed_at) || o.requested_date || "";
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// היום שאחרי — לגבול עליון לא כולל (כך גם מועד עם שניות או שברי שנייה נכלל ביום האחרון).
const nextDay = (d) => {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
};

// מצב הרצאה ← operational_status.
const KIND_OPS = { planned: ["assigned"], held: ["completed"] };
const OP_KIND = { assigned: "planned", completed: "held" };

// ״לא יצאו לפועל״ — כל מה שנפל, בכל שלב. שלושת הסוגים לא חופפים:
//   did_not_happen — נסגרה לפני שאושרה לשליחה למרצים · cancelled — בוטלה אחרי זה, עם מרצה משובץ או בלעדיו ·
//   not_held — המועד הגיע וההרצאה לא התקיימה.
// ״לחזור מאוחר יותר״ (future_opportunity) לא כאן: הפנייה עוד חיה, והיא במסך ״מעקב לקוחות״.
const FALLEN = [
  { q: { sales_status: "did_not_happen" }, field: "loss_reason" },
  { q: { sales_status: "approved", operational_status: "cancelled" }, field: "loss_reason" },
  { q: { sales_status: "approved", operational_status: "not_held" }, field: "not_held_reason" },
];
// ענפי השאילתה לפי קבוצת סיבות או סיבה אחת. סוג שאין לו סיבה מתאימה — יוצא מהרשימה.
function fallenBranches({ group = "all", reason = "all", lecturerIds } = {}) {
  const g = CLOSE_GROUPS.find((x) => x.key === group);
  const notHeld = ["client_cancelled", "lecturer_cancelled"];
  const branches = FALLEN.flatMap(({ q, field }) => {
    let allowed = null;
    if (g) allowed = field === "loss_reason" ? g.reasons : g.notHeld;
    if (reason !== "all") allowed = (allowed || (field === "loss_reason" ? LOSS_REASONS : notHeld)).filter((r) => r === reason);
    if (allowed && !allowed.length) return [];
    return [{ ...q, ...(allowed ? { [field]: { $in: allowed } } : {}), ...(lecturerIds?.length ? { assigned_lecturer_id: { $in: lecturerIds } } : {}) }];
  });
  // ״לא התקיימה״ נשמרת היום עם סיבה מהרשימה המלאה (loss_reason) — גם לפיה מסננים.
  if (g || reason !== "all") {
    const allowed = (g ? g.reasons : LOSS_REASONS).filter((r) => reason === "all" || r === reason);
    if (allowed.length) branches.push({ ...FALLEN[2].q, loss_reason: { $in: allowed }, ...(lecturerIds?.length ? { assigned_lecturer_id: { $in: lecturerIds } } : {}) });
  }
  return branches;
}
// באיזה שלב נפלה — נגזר מהנתונים הקיימים, בלי שדה נוסף.
const fellAt = (o) => {
  if (o.operational_status === "not_held") return "";
  if (o.sales_status === "did_not_happen") return o.call_completed_at ? "בירור וסגירת פרטים" : "ממתינה לשיחה";
  return o.assigned_lecturer_id ? "מתוכננת" : "התאמת מרצים";
};
const isFallen = (o) => o.sales_status === "did_not_happen" || ["cancelled", "not_held"].includes(o.operational_status);

// רק השדות שהמסך מציג — בלי תשובות הטופס, הערות וכו׳, כדי שכל עמוד יהיה קל.
const FIELDS = [
  "id", "inquiry_number", "account_id", "sales_status", "operational_status", "confirmed_datetime", "completed_at", "requested_date", "requested_time",
  "requested_topic", "assigned_lecturer_id", "confirmed_location", "requested_location", "lecture_format",
  "actual_attendees", "loss_reason", "not_held_reason", "close_note", "call_completed_at", "requester_name",
  "client_payment_status", "is_volunteer", "no_client_charge",
];

function baseQuery({ kinds, lecturerIds }) {
  return {
    sales_status: "approved",
    operational_status: { $in: kinds.flatMap((k) => KIND_OPS[k]) },
    assigned_lecturer_id: lecturerIds?.length ? { $in: lecturerIds } : { $ne: null },
  };
}

// AND של שתי קבוצות חלופות (OR), בלי $and: מכפלת הענפים. מפתח שמופיע בשני הענפים עם $in — חיתוך הרשימות.
// null = אין תנאי; [] = אין שום התאמה אפשרית.
function andOr(a, b) {
  if (!a) return b;
  if (!b) return a;
  const out = [];
  for (const x of a) {
    for (const y of b) {
      const merged = { ...x };
      let possible = true;
      for (const [key, value] of Object.entries(y)) {
        if (!(key in merged)) merged[key] = value;
        else if (merged[key]?.$in && value?.$in) {
          const keep = new Set(value.$in);
          merged[key] = { $in: merged[key].$in.filter((v) => keep.has(v)) };
          if (!merged[key].$in.length) possible = false;
        } else throw new Error(`andOr: conflicting condition on ${key}`);
      }
      if (possible) out.push(merged);
    }
  }
  return out;
}

// היקף התצוגה (נתוני הדמו מוסתרים) — אותו כלל כמו inDisplayScope בלוח, מאותם קבועים.
async function scopeOr(E) {
  if (!SCOPE_ENABLED) return null;
  const names = { $regex: `^\\s*(${SHOWN_ORGS.map(escapeRegex).join("|")})\\s*$`, $options: "i" };
  const accounts = rowsOf(await E.Account.filter({ account_name: names }, { limit: 100 }));
  const branches = [{ created_date: { $gte: `${SHOWN_FROM}T00:00:00` } }];
  if (accounts.length) branches.unshift({ account_id: { $in: accounts.map((a) => a.id) } });
  return branches;
}

// חיפוש חופשי: שם הלקוח (דרך טבלת הלקוחות), נושא ההרצאה או מספר הפנייה (״1042״ / ״פנייה 1042״). ללא תלות באותיות גדולות/קטנות.
async function searchOr(E, q) {
  const text = String(q || "").trim();
  if (!text) return null;
  const rx = { $regex: escapeRegex(text), $options: "i" };
  const accounts = rowsOf(await E.Account.filter({ account_name: rx }, { limit: 300 }));
  const branches = [{ requested_topic: rx }];
  const number = text.match(/^(?:פנייה\s*)?(\d{1,9})$/)?.[1];
  if (number) branches.push({ inquiry_number: Number(number) });
  if (accounts.length) branches.push({ account_id: { $in: accounts.map((a) => a.id) } });
  return branches;
}

// kind: planned / held / cancelled (״לא יצאה לפועל״, בכל שלב). statusKey: הסטטוס התפעולי, או did_not_happen.
// המועד: של הרצאה — המאושר; של מה שנפל — המאושר אם נקבע, ואחרת המבוקש.
function lectureView(o, orgOf, returned) {
  const fallen = isFallen(o);
  return {
    id: o.id,
    // מספר הפנייה הקבוע — מזהה את ההרצאה גם כשאין לה שם.
    number: o.inquiry_number || null,
    kind: fallen ? "cancelled" : OP_KIND[o.operational_status],
    statusKey: o.sales_status === "did_not_happen" ? "did_not_happen" : o.operational_status,
    day: dayOf(o),
    time: o.confirmed_datetime ? timePart(o.confirmed_datetime) : o.requested_time || "",
    org: orgOf.get(o.account_id) || o.requester_name || "",
    topic: o.requested_topic || "",
    lecturer: o.assigned_lecturer_id || "",
    location: o.confirmed_location || o.requested_location || "",
    format: o.lecture_format || "",
    actualAttendees: o.actual_attendees ?? null,
    closed: isClosedRecord(o),
    free: isFreeRecord(o),
    reason: !fallen ? "" : o.loss_reason ? labelOf("loss_reason", o.loss_reason) : o.operational_status === "not_held" ? labelOf("not_held_reason", o.not_held_reason) : "",
    // המפתח של הסיבה — לסינון בלחיצה. ״אחר״ ובלי סיבה: אין לפי מה לסנן.
    reasonKey: fallen ? [o.loss_reason, o.operational_status === "not_held" ? o.not_held_reason : ""].find((r) => LOSS_REASONS.includes(r)) || "" : "",
    fellAt: fallen ? fellAt(o) : "",
    returnedAt: returned.get(o.id) || "",
    closeNote: fallen ? o.close_note || "" : "",
  };
}

// returned — Map של פניות שהוחזרו (רק ברשימות; היומן לא מציג את הסימון).
async function withOrgs(E, rows, returned = new Map()) {
  const ids = [...new Set(rows.map((o) => o.account_id).filter(Boolean))];
  const accounts = ids.length ? rowsOf(await E.Account.filter({ id: { $in: ids } }, { limit: ids.length })) : [];
  const orgOf = new Map(accounts.map((a) => [a.id, a.account_name]));
  return rows.map((o) => lectureView(o, orgOf, returned));
}

const BATCH = 500;
const RANGE_MAX = 2000;

// יומן: כל ההרצאות המתוכננות ושהתקיימו בטווח (רשת חודש אחד — עד 42 ימים), לפי מועד.
export async function lecturesInRange(service, { from, to, lecturerIds }) {
  const E = service.entities;
  const query = {
    ...baseQuery({ kinds: ["planned", "held"], lecturerIds }),
    confirmed_datetime: { $gte: `${from}T00:00:00`, $lt: `${nextDay(to)}T00:00:00` },
  };
  const scope = await scopeOr(E);
  if (scope) query.$or = scope;
  const rows = [];
  for (let skip = 0; skip < RANGE_MAX; skip += BATCH) {
    const batch = rowsOf(await E.Opportunity.filter(query, "confirmed_datetime", BATCH, skip, FIELDS));
    rows.push(...batch);
    if (batch.length < BATCH) break;
  }
  return withOrgs(E, rows);
}

// רשימה: עמוד אחד + מספר התוצאות הכולל, לפי המסננים. sort: desc = האחרונה קודם.
export async function lecturesPage(service, { tab, ...f }) {
  return tab === "fallen" ? fallenPage(service, f) : heldPage(service, f);
}

const formatQuery = (format) =>
  format === "virtual" ? { lecture_format: "virtual" } : format === "physical" ? { lecture_format: { $ne: "virtual" } } : {};

// completed — ״הושלמו״: רק הרצאות שהלקוח שילם עליהן או שהטיפול בהן הסתיים (client-paid.js).
async function heldPage(service, { page, pageSize, lecturerIds, from, to, format, q, sort, completed = false }) {
  const E = service.entities;
  const query = { ...baseQuery({ kinds: ["held"], lecturerIds }), ...formatQuery(format), ...(completed ? { client_payment_status: PAID } : {}) };
  const range = {};
  // המועד המאושר כולל שעה — לכן גבול עליון לא כולל של היום שאחרי.
  if (from) range.$gte = `${from}T00:00:00`;
  if (to) range.$lt = `${nextDay(to)}T00:00:00`;
  if (Object.keys(range).length) query.confirmed_datetime = range;
  const [scope, search] = await Promise.all([scopeOr(E), searchOr(E, q)]);
  const or = andOr(scope, search);
  if (or && !or.length) return { items: [], total: 0 };
  if (or) query.$or = or;
  const [total, rows] = await Promise.all([
    E.Opportunity.count(query),
    E.Opportunity.filter(query, `${sort === "asc" ? "" : "-"}confirmed_datetime`, pageSize, (page - 1) * pageSize, FIELDS),
  ]);
  const items = rowsOf(rows);
  return { items: await withOrgs(E, items, await returnedMap(E, items.map((o) => o.id))), total };
}

// למה שנפל אין שדה מועד אחד (מאושר בחלק, מבוקש באחר), ולכן המיון, טווח התאריכים והחלוקה לעמודים נעשים כאן,
// על שורות קלות (FIELDS) ועד RANGE_MAX מהן. שמות הלקוחות נטענים רק לעמוד שמוצג. בלי מועד — תמיד בסוף.
async function fallenPage(service, { page, pageSize, lecturerIds, from, to, format, group, reason, q, sort }) {
  const E = service.entities;
  const [scope, search] = await Promise.all([scopeOr(E), searchOr(E, q)]);
  const or = andOr(andOr(fallenBranches({ group, reason, lecturerIds }), scope), search);
  if (!or?.length) return { items: [], total: 0 };
  const rows = [];
  for (let skip = 0; skip < RANGE_MAX; skip += BATCH) {
    const batch = rowsOf(await E.Opportunity.filter({ ...formatQuery(format), $or: or }, "-created_date", BATCH, skip, FIELDS));
    rows.push(...batch);
    if (batch.length < BATCH) break;
  }
  const dir = sort === "asc" ? 1 : -1;
  const list = rows
    .map((o) => ({ o, day: dayOf(o) }))
    .filter(({ day }) => (!from || day >= from) && (!to || (day && day <= to)))
    .sort((a, b) => (!a.day || !b.day ? (a.day ? -1 : b.day ? 1 : 0) : dir * a.day.localeCompare(b.day)));
  const items = list.slice((page - 1) * pageSize, page * pageSize).map((x) => x.o);
  return { items: await withOrgs(E, items, await returnedMap(E, items.map((o) => o.id))), total: list.length };
}

// המונים שעל הלשוניות — בלי מסננים, באותו היקף תצוגה.
export async function lectureCounts(service) {
  const E = service.entities;
  const scope = await scopeOr(E);
  const [held, fallen] = await Promise.all([
    E.Opportunity.count({ ...baseQuery({ kinds: ["held"] }), ...(scope ? { $or: scope } : {}) }),
    E.Opportunity.count({ $or: andOr(fallenBranches(), scope) }),
  ]);
  return { held, fallen };
}