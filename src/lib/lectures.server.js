// שאילתות ״לוח הרצאות״ בשרת: טווח תאריכים ליומן (חודש) ועמוד בארכיון.
// כל שאילתה מחזירה רק את מה שמוצג — חודש אחד או עמוד אחד, ושמות הלקוחות שלהם — ולכן אין תלות במגבלת 500
// של נתוני הלוח הראשי, והמסך לא מכביד גם כשהמאגר גדל. אין כאן כתיבה: קריאה בלבד.
//
// מהי הרצאה: פנייה שאושרה ושובץ לה מרצה. מועד ההרצאה הוא confirmed_datetime — שדה חובה בכל מצבי ההרצאה
// (process.server.js: assigned / completed / not_held), ולכן המיון והסינון לפי תאריך נעשים עליו.
// הרצאה שבוטלה אחרי שיבוץ שומרת את המרצה ואת המועד, ומוצגת בארכיון עם סיבת הביטול.
// פנייה שבוטלה לפני שיבוץ לא הפכה להרצאה — היא מוצגת בארכיון בתצוגה נפרדת (״בוטלו ← לפני שיבוץ״, DROP_TYPES).
import { PAID, isClosedRecord, isFreeRecord } from "@/lib/client-paid";
import { SCOPE_ENABLED, SHOWN_ORGS, SHOWN_FROM } from "@/lib/display-scope";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const datePart = (dt) => (dt ? String(dt).slice(0, 10) : "");
const timePart = (dt) => (dt ? String(dt).slice(11, 16) : "");
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// היום שאחרי — לגבול עליון לא כולל (כך גם מועד עם שניות או שברי שנייה נכלל ביום האחרון).
const nextDay = (d) => {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
};

// מצב הרצאה ← operational_status.
export const KIND_OPS = { planned: ["assigned"], held: ["completed"], cancelled: ["cancelled", "not_held"] };
const OP_KIND = { assigned: "planned", completed: "held", cancelled: "cancelled", not_held: "cancelled" };

// ״בוטלו ← לפני שיבוץ״ — פניות שבוטלו לפני שנקבע להן מרצה. שני סוגים (התנאי לכל סוג):
//   did_not_happen — ״לא יצאה לפועל״: בוטלה לפני אישור ההזמנה (adminCancelLecture ב-inquiry-fns.js).
//   cancelled — ״בוטלה לפני שיבוץ״: ההזמנה אושרה (ואולי כבר נשלחו בקשות זמינות), ובוטלה לפני שנקבע מרצה.
// ״נסגרה כהזדמנות עתידית״ לא נכללת: זה לא ביטול, ושום מסך לא קובע אותה (נתונים ישנים בלבד).
// לפניות האלה אין מועד מאושר, ולכן בתצוגה הזו המיון וסינון התאריכים לפי המועד המבוקש (requested_date),
// וסינון המרצים לא חל (לא שובץ מרצה). התצוגות לא חופפות: בארכיון ההרצאות (baseQuery) חובה מרצה משובץ.
export const DROP_TYPES = {
  did_not_happen: { sales_status: "did_not_happen" },
  cancelled: { sales_status: "approved", operational_status: "cancelled", assigned_lecturer_id: null },
};
// מבנה התצוגה: פנייה שבוטלה לפני שיבוץ = kind ״dropped״ (ראו lectureView).
const isDropped = (o) => o.sales_status === "did_not_happen" || (o.operational_status === "cancelled" && !o.assigned_lecturer_id);

// רק השדות שהמסך מציג — בלי תשובות הטופס, הערות וכו׳, כדי שכל עמוד יהיה קל.
const FIELDS = [
  "id", "account_id", "sales_status", "operational_status", "confirmed_datetime", "completed_at", "requested_date", "requested_time",
  "requested_topic", "assigned_lecturer_id", "confirmed_location", "requested_location", "lecture_format",
  "actual_attendees", "loss_reason", "requester_name", "client_payment_status", "is_volunteer", "no_client_charge",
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

// חיפוש חופשי: שם הלקוח (דרך טבלת הלקוחות) או נושא ההרצאה. ללא תלות באותיות גדולות/קטנות.
async function searchOr(E, q) {
  const text = String(q || "").trim();
  if (!text) return null;
  const rx = { $regex: escapeRegex(text), $options: "i" };
  const accounts = rowsOf(await E.Account.filter({ account_name: rx }, { limit: 300 }));
  const branches = [{ requested_topic: rx }];
  if (accounts.length) branches.push({ account_id: { $in: accounts.map((a) => a.id) } });
  return branches;
}

// kind: planned / held / cancelled, או dropped — פנייה שבוטלה לפני שיבוץ (המועד שלה הוא המועד המבוקש).
// statusKey: הסטטוס התפעולי, או did_not_happen (״לא יצאה לפועל״).
function lectureView(o, orgOf) {
  const dropped = isDropped(o);
  return {
    id: o.id,
    kind: dropped ? "dropped" : OP_KIND[o.operational_status],
    statusKey: o.sales_status === "did_not_happen" ? "did_not_happen" : o.operational_status,
    day: dropped ? o.requested_date || "" : datePart(o.confirmed_datetime) || datePart(o.completed_at) || o.requested_date || "",
    time: !dropped && o.confirmed_datetime ? timePart(o.confirmed_datetime) : o.requested_time || "",
    org: orgOf.get(o.account_id) || o.requester_name || "",
    topic: o.requested_topic || "",
    lecturer: o.assigned_lecturer_id || "",
    location: o.confirmed_location || o.requested_location || "",
    format: o.lecture_format || "",
    actualAttendees: o.actual_attendees ?? null,
    lossReason: o.loss_reason || "",
    closed: isClosedRecord(o),
    free: isFreeRecord(o),
  };
}

async function withOrgs(E, rows) {
  const ids = [...new Set(rows.map((o) => o.account_id).filter(Boolean))];
  const accounts = ids.length ? rowsOf(await E.Account.filter({ id: { $in: ids } }, { limit: ids.length })) : [];
  const orgOf = new Map(accounts.map((a) => [a.id, a.account_name]));
  return rows.map((o) => lectureView(o, orgOf));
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

// ארכיון: עמוד אחד + מספר התוצאות הכולל, לפי המסננים. sort: desc = האחרונה קודם.
// stage: after = הרצאות (ברירת המחדל); before = פניות שבוטלו לפני שיבוץ (DROP_TYPES), dropType = סוג אחד או all.
// בתצוגת before אין kinds ואין סינון מרצים, והתאריך הוא המועד המבוקש.
export async function lecturesPage(service, { page, pageSize, kinds, lecturerIds, from, to, format, reasons, q, sort, stage = "after", dropType = "all", completed = false }) {
  const E = service.entities;
  const dropped = stage === "before";
  const query = dropped ? {} : baseQuery({ kinds, lecturerIds });
  // ״הושלמו״: רק הרצאות שהתקיימו ונסגרו (client-paid.js).
  if (completed && !dropped) Object.assign(query, { operational_status: "completed", client_payment_status: PAID });
  const dateField = dropped ? "requested_date" : "confirmed_datetime";
  const range = {};
  // המועד המבוקש הוא תאריך בלבד (YYYY-MM-DD); המועד המאושר כולל שעה — לכן גבול עליון לא כולל של היום שאחרי.
  if (from) range.$gte = dropped ? from : `${from}T00:00:00`;
  if (to && dropped) range.$lte = to;
  if (to && !dropped) range.$lt = `${nextDay(to)}T00:00:00`;
  if (Object.keys(range).length) query[dateField] = range;
  if (format === "virtual") query.lecture_format = "virtual";
  if (format === "physical") query.lecture_format = { $ne: "virtual" };
  // סיבת ביטול קיימת רק בהרצאות שבוטלו — בחירה בה מציגה רק אותן.
  if (reasons?.length) query.loss_reason = { $in: reasons };

  // סוגי ״לפני שיבוץ״ הם חלופות (OR), ולכן מצטרפים להיקף התצוגה ולחיפוש דרך andOr.
  const types = dropped ? (DROP_TYPES[dropType] ? [DROP_TYPES[dropType]] : Object.values(DROP_TYPES)) : null;
  const [scope, search] = await Promise.all([scopeOr(E), searchOr(E, q)]);
  const or = andOr(andOr(types, scope), search);
  if (or && !or.length) return { items: [], total: 0 };
  if (or) query.$or = or;

  const sortBy = `${sort === "asc" ? "" : "-"}${dateField}`;
  const [total, rows] = await Promise.all([
    E.Opportunity.count(query),
    E.Opportunity.filter(query, sortBy, pageSize, (page - 1) * pageSize, FIELDS),
  ]);
  return { items: await withOrgs(E, rowsOf(rows)), total };
}
