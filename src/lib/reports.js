// חישובי מסך הדוחות — פונקציות טהורות, בלי גישה לשרת או לדפדפן.
// הנתונים מגיעים מהשרת כמו שהם במערכת (adminLoadReportData), וכל מספר מחושב מחדש בכל טעינה,
// כך שהדוח תמיד משקף את המצב בפועל של הפניות וההרצאות.
//
// כללי שיוך לתקופה:
// - הרצאה (התקיימה / מתוכננת / בוטלה) — לפי תאריך ההרצאה.
// - פנייה חדשה — לפי תאריך הפתיחה.
// - אישור — לפי מועד האישור. פנייה שלא יצאה לפועל — לפי מועד העדכון האחרון שלה.
import { labelOf } from "@/lib/enum-labels";
import { isFreeRecord } from "@/lib/client-paid";

export const TZ = "Asia/Jerusalem";
const DAY_MS = 86_400_000;

// ---------- תאריכים ----------

const pad = (n) => String(n).padStart(2, "0");
export const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const parts = (day) => day.split("-").map(Number);
const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

// מוסיף חודשים לתאריך YYYY-MM-DD (היום נחתך לסוף החודש כשצריך).
export function addMonths(day, n) {
  const [y, m, d] = parts(day);
  const idx = y * 12 + (m - 1) + n;
  const ny = Math.floor(idx / 12);
  const nm = (idx % 12) + 1;
  return ymd(ny, nm, Math.min(d, daysInMonth(ny, nm)));
}

export function addDays(day, n) {
  const [y, m, d] = parts(day);
  const t = new Date(Date.UTC(y, m - 1, d) + n * DAY_MS);
  return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export const daysBetween = (a, b) => {
  const [y1, m1, d1] = parts(a);
  const [y2, m2, d2] = parts(b);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / DAY_MS);
};

// חותמת זמן מהמסד (UTC, לפעמים בלי Z) → אובייקט Date.
export function toDate(value) {
  if (!value) return null;
  const s = String(value);
  const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(s) || s.length <= 10 ? s : `${s}Z`;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

const dayFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

// היום (YYYY-MM-DD) בשעון ישראל של חותמת זמן.
export function dayOf(value) {
  if (!value) return "";
  const s = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = toDate(s);
  return d ? dayFormatter.format(d) : "";
}

export const todayOf = (now = new Date()) => dayFormatter.format(now);

// תאריך ההרצאה: המועד שאושר (נשמר כשעה מקומית), אחרת המועד המבוקש, אחרת יום הסימון ״התקיימה״.
export function lectureDayOf(o) {
  if (o.confirmed_datetime) return String(o.confirmed_datetime).slice(0, 10);
  if (o.requested_date) return String(o.requested_date).slice(0, 10);
  return dayOf(o.completed_at);
}

// ---------- תקופות ----------

export const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const SHORT_MONTHS = ["ינו׳", "פבר׳", "מרץ", "אפר׳", "מאי", "יוני", "יולי", "אוג׳", "ספט׳", "אוק׳", "נוב׳", "דצמ׳"];

export const PRESETS = [
  { id: "this_month", label: "החודש" },
  { id: "last_month", label: "החודש שעבר" },
  { id: "this_quarter", label: "הרבעון" },
  { id: "last_quarter", label: "הרבעון הקודם" },
  { id: "this_year", label: "השנה" },
  { id: "last_year", label: "השנה שעברה" },
  { id: "ytd", label: "מתחילת השנה" },
  { id: "last_12", label: "12 חודשים אחרונים" },
  { id: "all", label: "מאז ומעולם" },
];
export const PRESET_IDS = PRESETS.map((p) => p.id);

// תחילת הרבעון / השנה שבהם נמצא היום, לפי חודש פתיחת השנה (1 = ינואר, 9 = ספטמבר).
function startOfUnit(day, unit, yearStart = 1) {
  const [y, m] = parts(day);
  if (unit === "month") return ymd(y, m, 1);
  const offset = (m - yearStart + 12) % 12; // חודשים מתחילת השנה
  const back = unit === "quarter" ? offset % 3 : offset;
  return addMonths(ymd(y, m, 1), -back);
}
const UNIT_MONTHS = { month: 1, quarter: 3, year: 12, rolling12: 12 };

// תקופה = { unit, start, end } (תאריכים כוללים). unit: month | quarter | year | rolling12 | custom | all.
export function periodFromPreset(id, { today, yearStart = 1 } = {}) {
  const t = today || todayOf();
  const unitPeriod = (unit, shift = 0) => {
    const start = addMonths(startOfUnit(t, unit, yearStart), shift * UNIT_MONTHS[unit]);
    return { unit, start, end: addDays(addMonths(start, UNIT_MONTHS[unit]), -1) };
  };
  switch (id) {
    case "this_month": return unitPeriod("month");
    case "last_month": return unitPeriod("month", -1);
    case "this_quarter": return unitPeriod("quarter");
    case "last_quarter": return unitPeriod("quarter", -1);
    case "this_year": return unitPeriod("year");
    case "last_year": return unitPeriod("year", -1);
    case "ytd": return { unit: "custom", start: startOfUnit(t, "year", yearStart), end: t };
    case "last_12": {
      const start = addMonths(startOfUnit(t, "month"), -11);
      return { unit: "rolling12", start, end: addDays(addMonths(start, 12), -1) };
    }
    case "all": return { unit: "all", start: "2000-01-01", end: addMonths(t, 24) };
    default: return unitPeriod("quarter");
  }
}

export function customPeriod(from, to) {
  const [a, b] = from <= to ? [from, to] : [to, from];
  return { unit: "custom", start: a, end: b };
}

// החצים: התקופה הקודמת / הבאה באותו אורך.
export function shiftPeriod(p, dir) {
  if (p.unit === "all") return p;
  if (UNIT_MONTHS[p.unit]) {
    const start = addMonths(p.start, dir * UNIT_MONTHS[p.unit]);
    return { unit: p.unit, start, end: addDays(addMonths(start, UNIT_MONTHS[p.unit]), -1) };
  }
  const len = daysBetween(p.start, p.end) + 1;
  return { unit: "custom", start: addDays(p.start, dir * len), end: addDays(p.end, dir * len) };
}

export const COMPARE_OPTIONS = [
  { id: "previous", label: "התקופה הקודמת" },
  { id: "last_year", label: "אותה תקופה אשתקד" },
  { id: "none", label: "בלי השוואה" },
];

export function comparePeriod(p, mode) {
  if (mode === "none" || p.unit === "all") return null;
  if (mode === "last_year") return { unit: p.unit, start: addMonths(p.start, -12), end: addMonths(p.end, -12) };
  return shiftPeriod(p, -1);
}

const fmtDay = (day) => {
  const [y, m, d] = parts(day);
  return `${pad(d)}/${pad(m)}/${y}`;
};

export function periodLabel(p, yearStart = 1) {
  const [y, m] = parts(p.start);
  const [ey, em] = parts(p.end);
  const span = y === ey ? `${MONTHS[m - 1]} עד ${MONTHS[em - 1]} ${y}` : `${MONTHS[m - 1]} ${y} עד ${MONTHS[em - 1]} ${ey}`;
  switch (p.unit) {
    case "month": return { title: `${MONTHS[m - 1]} ${y}`, range: "" };
    case "quarter": {
      const q = Math.floor(((m - yearStart + 12) % 12) / 3) + 1;
      return { title: `רבעון ${q}`, range: span };
    }
    case "year": return yearStart === 1 ? { title: `שנת ${y}`, range: "" } : { title: `שנת פעילות ${y}–${ey}`, range: span };
    case "rolling12": return { title: "12 חודשים", range: span };
    case "all": return { title: "מאז ומעולם", range: "" };
    default: return { title: "טווח תאריכים", range: `${fmtDay(p.start)} עד ${fmtDay(p.end)}` };
  }
}

// ביטוי קצר למשפט הסיכום: ״החודש״, ״בנובמבר 2026״ וכו׳.
function periodPhrase(p, today, yearStart) {
  const current = p.start <= today && today <= p.end;
  const l = periodLabel(p, yearStart);
  if (current && p.unit === "month") return "החודש";
  if (current && p.unit === "quarter") return "ברבעון הנוכחי";
  if (current && p.unit === "year") return "השנה";
  if (p.unit === "all") return "מאז שהמערכת פועלת";
  if (p.unit === "custom" || p.unit === "rolling12") return "בתקופה שנבחרה";
  return `ב${l.title}`;
}

// ---------- סינון ----------

export const FORMAT_LABELS = { physical: "פיזי", virtual: "מקוון" };
export const PAY_TYPES = { paid: "בתשלום", volunteer: "בהתנדבות" };
export const EMPTY_FILTERS = { lecturer: "", category: "", source: "", format: "", payType: "" };

export function applyFilters(data, filters = EMPTY_FILTERS) {
  const f = { ...EMPTY_FILTERS, ...filters };
  const accounts = new Map((data.accounts || []).map((a) => [a.id, a]));
  const base = (data.opportunities || []).filter((o) => {
    if (!accounts.has(o.account_id)) return false; // כמו בלוח: פנייה בלי לקוח קיים לא נספרת
    if (f.category && accounts.get(o.account_id)?.account_category !== f.category) return false;
    if (f.source && o.lead_source !== f.source) return false;
    if (f.format && o.lecture_format !== f.format) return false;
    if (f.payType === "volunteer" && !isFreeRecord(o)) return false;
    if (f.payType === "paid" && isFreeRecord(o)) return false;
    return true;
  });
  const opportunities = f.lecturer ? base.filter((o) => o.assigned_lecturer_id === f.lecturer) : base;
  const ids = new Set(opportunities.map((o) => o.id));
  // בקשות זמינות: עם מסנן מרצה — כל הבקשות שנשלחו אליו, גם בפניות ששובץ אליהן מרצה אחר.
  const baseIds = new Set(base.map((o) => o.id));
  return {
    ...data,
    accounts,
    opportunities,
    checks: (data.checks || []).filter((c) => baseIds.has(c.opportunity_id) && (!f.lecturer || c.lecturer_id === f.lecturer)),
    feedback: (data.feedback || []).filter((x) => ids.has(x.opportunity_id)),
    // יומן הפעילות: שינויים בבקשות זמינות לפי המרצה, ושינויים בפנייה לפי הפניות שאחרי הסינון.
    logs: (data.logs || []).filter((l) => (l.entity === "AvailabilityCheck"
      ? baseIds.has(l.opportunity_id) && (!f.lecturer || l.lecturer_id === f.lecturer)
      : ids.has(l.opportunity_id))),
    // מאיזה יום יש נתונים במערכת — לפני הסינון, כדי שסינון לא ייראה כמו ״אין נתונים״.
    firstDay: firstDataDay(data),
  };
}

// ---------- סיווג ----------

export const inRange = (day, p) => !!day && day >= p.start && day <= p.end;
export const isHeld = (o) => o.operational_status === "completed";
export const isCancelled = (o) => ["cancelled", "not_held"].includes(o.operational_status);
export const isLost = (o) => o.sales_status === "did_not_happen";
// הרצאה שנקבעה ועדיין לא התקיימה ולא בוטלה.
export const isScheduled = (o) =>
  o.sales_status === "approved" && ["assigned", "availability_received", "coordinating", "awaiting_assignment", "not_started"].includes(o.operational_status) && !!o.assigned_lecturer_id;

const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const round1 = (x) => (x === null ? null : Math.round(x * 10) / 10);

// המדדים של תקופה אחת. `cutoff` (אופציונלי) — יום אחרון שנספר, להשוואה הוגנת של תקופה שעדיין לא נגמרה.
export function computePeriod(fd, p, { today, cutoff } = {}) {
  const t = today || todayOf();
  const end = cutoff && cutoff < p.end ? cutoff : p.end;
  const range = { start: p.start, end };
  const opps = fd.opportunities;

  const held = opps.filter((o) => isHeld(o) && inRange(lectureDayOf(o), range));
  const planned = opps.filter((o) => isScheduled(o) && inRange(lectureDayOf(o), p) && lectureDayOf(o) >= t);
  // מועד ההרצאה עבר, אבל היא לא סומנה ״התקיימה״ ולא בוטלה — לא נספרת עד שיסומן.
  const unconfirmed = opps.filter((o) => isScheduled(o) && inRange(lectureDayOf(o), range) && lectureDayOf(o) < t);
  const cancelled = opps.filter((o) => isCancelled(o) && inRange(lectureDayOf(o), range));
  const fresh = opps.filter((o) => inRange(dayOf(o.created_date), range));
  const approved = opps.filter((o) => o.sales_status === "approved" && inRange(dayOf(o.approved_at), range));
  const lost = opps.filter((o) => isLost(o) && inRange(dayOf(o.updated_date), range));

  const assignDays = approved
    .map((o) => {
      const a = toDate(o.created_date);
      const b = toDate(o.approved_at);
      return a && b && b >= a ? (b - a) / DAY_MS : null;
    })
    .filter((x) => x !== null);

  const paidHeld = held.filter((o) => !isFreeRecord(o) && Number(o.quoted_amount) > 0);
  const revenue = paidHeld.reduce((s, o) => s + Number(o.quoted_amount), 0);

  const heldIds = new Set(held.map((o) => o.id));
  const ratings = [];
  const ratedIds = [];
  for (const o of held) {
    const fb = fd.feedback.filter((x) => x.opportunity_id === o.id && Number(x.rating) > 0);
    const r = fb.length ? avg(fb.map((x) => Number(x.rating))) : Number(o.client_rating) > 0 ? Number(o.client_rating) : null;
    if (r !== null) {
      ratings.push(r);
      ratedIds.push(o.id);
    }
  }

  const openPay = held.filter((o) => !isFreeRecord(o) && ["pending", "invoiced"].includes(o.client_payment_status || "pending"));

  const decided = approved.length + lost.length;
  return {
    held: { value: held.length, ids: held.map((o) => o.id) },
    planned: { value: planned.length, ids: planned.map((o) => o.id) },
    unconfirmed: { value: unconfirmed.length, ids: unconfirmed.map((o) => o.id) },
    cancelled: { value: cancelled.length, ids: cancelled.map((o) => o.id) },
    newInquiries: { value: fresh.length, ids: fresh.map((o) => o.id) },
    closeRate: { value: decided ? Math.round((approved.length / decided) * 100) : null, ids: [...approved, ...lost].map((o) => o.id), approved: approved.length, lost: lost.length },
    timeToAssign: { value: round1(avg(assignDays)), ids: approved.map((o) => o.id) },
    revenue: { value: revenue, ids: paidHeld.map((o) => o.id) },
    rating: { value: round1(avg(ratings)), count: ratings.length, ids: ratedIds },
    openPayments: { value: openPay.length, ids: openPay.map((o) => o.id), sum: openPay.reduce((s, o) => s + (Number(o.quoted_amount) || 0), 0) },
    _held: held,
    _lost: lost,
    _cancelled: cancelled,
    _fresh: fresh,
    _heldIds: heldIds,
    _range: range,
  };
}

// ---------- השוואה ----------

// כיוון טוב לכל מדד: ״up״ = יותר זה טוב, ״down״ = פחות זה טוב.
export const GOOD_DIRECTION = { held: "up", planned: "up", newInquiries: "up", closeRate: "up", timeToAssign: "down", revenue: "up", rating: "up", cancelled: "down", openPayments: "down" };

export function delta(key, cur, prev) {
  if (cur === null || cur === undefined || prev === null || prev === undefined) return null;
  const diff = round1(cur - prev);
  const pct = prev ? Math.round(((cur - prev) / prev) * 100) : null;
  const tone = diff === 0 ? "same" : (diff > 0) === (GOOD_DIRECTION[key] !== "down") ? "good" : "bad";
  return { diff, pct, tone };
}

// ---------- סדרות לגרף ----------

// גודל עמודה אוטומטי לפי אורך התקופה: עד חודש וחצי — שבועות, עד שנתיים — חודשים, מעבר — רבעונים.
export function autoGrain(p) {
  const len = daysBetween(p.start, p.end) + 1;
  if (len <= 45) return "week";
  if (len <= 731) return "month";
  return "quarter";
}

export function buckets(p, grain, yearStart = 1) {
  const out = [];
  if (grain === "week") {
    let s = p.start;
    while (s <= p.end && out.length < 60) {
      const e = addDays(s, 6) < p.end ? addDays(s, 6) : p.end;
      const [, m, d] = parts(s);
      out.push({ start: s, end: e, label: `${d}/${m}` });
      s = addDays(e, 1);
    }
    return out;
  }
  const step = grain === "quarter" ? 3 : 1;
  let s = grain === "quarter" ? startOfUnit(p.start, "quarter", yearStart) : startOfUnit(p.start, "month");
  while (s <= p.end && out.length < 60) {
    const e = addDays(addMonths(s, step), -1);
    const [y, m] = parts(s);
    const label = grain === "quarter" ? `${SHORT_MONTHS[m - 1]}–${SHORT_MONTHS[(m + 1) % 12]} ${String(y).slice(2)}` : `${SHORT_MONTHS[m - 1]} ${String(y).slice(2)}`;
    out.push({ start: s < p.start ? p.start : s, end: e > p.end ? p.end : e, label });
    s = addMonths(s, step);
  }
  return out;
}

export function series(fd, p, grain, { today, yearStart = 1 } = {}) {
  const t = today || todayOf();
  // ״מאז ומעולם״ — מתחילים מהנתון הראשון שיש, לא משנת 2000.
  let period = p;
  if (p.unit === "all") {
    const days = fd.opportunities.map((o) => lectureDayOf(o) || dayOf(o.created_date)).filter(Boolean).sort();
    period = { unit: "all", start: days[0] || t, end: t };
  }
  const g = grain === "auto" || !grain ? autoGrain(period) : grain;
  return buckets(period, g, yearStart).map((b) => {
    const held = fd.opportunities.filter((o) => isHeld(o) && inRange(lectureDayOf(o), b));
    const planned = fd.opportunities.filter((o) => isScheduled(o) && inRange(lectureDayOf(o), b) && lectureDayOf(o) >= t);
    return { ...b, held: held.length, planned: planned.length, ids: [...held, ...planned].map((o) => o.id) };
  });
}

// ---------- פירוטים ----------

export function lecturerRows(fd, p, cur, lecturers = []) {
  const name = new Map(lecturers.map((l) => [l.id, l.full_name || l.name || ""]));
  const rows = new Map();
  const get = (id) => rows.get(id) || rows.set(id, { id, name: name.get(id) || "מרצה שנמחק", sent: 0, approved: 0, declined: 0, waiting: 0, responseHours: [], held: 0, heldIds: [], ratings: [] }).get(id);
  for (const c of fd.checks) {
    if (c.delivery_status === "draft" || c.availability_request_status === "cancelled") continue;
    if (!inRange(dayOf(c.sent_at || c.created_date), cur._range)) continue;
    const r = get(c.lecturer_id);
    r.sent += 1;
    if (c.availability_request_status === "available") r.approved += 1;
    else if (c.availability_request_status === "unavailable") r.declined += 1;
    else r.waiting += 1;
    const a = toDate(c.sent_at);
    const b = toDate(c.responded_at);
    if (a && b && b >= a) r.responseHours.push((b - a) / 3_600_000);
  }
  for (const o of cur._held) {
    if (!o.assigned_lecturer_id) continue;
    const r = get(o.assigned_lecturer_id);
    r.held += 1;
    r.heldIds.push(o.id);
    const fb = fd.feedback.filter((x) => x.opportunity_id === o.id && Number(x.rating) > 0);
    if (fb.length) r.ratings.push(avg(fb.map((x) => Number(x.rating))));
  }
  return [...rows.values()]
    .map((r) => ({
      id: r.id,
      name: r.name,
      sent: r.sent,
      approved: r.approved,
      declined: r.declined,
      waiting: r.waiting,
      approvalRate: r.sent ? Math.round((r.approved / r.sent) * 100) : null,
      responseHours: median(r.responseHours),
      held: r.held,
      heldIds: r.heldIds,
      rating: round1(avg(r.ratings)),
    }))
    .sort((a, b) => b.held - a.held || b.sent - a.sent || a.name.localeCompare(b.name, "he"));
}

function groupBy(list, keyOf, labelOfKey) {
  const m = new Map();
  for (const o of list) {
    const k = keyOf(o) || "";
    const g = m.get(k) || m.set(k, { key: k, label: k ? labelOfKey(k) : "לא צוין", ids: [] }).get(k);
    g.ids.push(o.id);
  }
  return [...m.values()].map((g) => ({ ...g, value: g.ids.length })).sort((a, b) => b.value - a.value);
}

export const lossBreakdown = (cur) => groupBy(cur._lost, (o) => o.loss_reason, (k) => labelOf("loss_reason", k));
// הרצאות שבוטלו או לא התקיימו, לפי מי ביטל (השדה נשמר מ-16/12/2026; לפני כן — ״לא צוין״).
export const cancelBreakdown = (cur) => groupBy(cur._cancelled, (o) => o.not_held_reason, (k) => labelOf("not_held_reason", k));
export const sourceBreakdown = (cur) => groupBy(cur._fresh, (o) => o.lead_source, (k) => labelOf("lead_source", k));
export const categoryBreakdown = (fd, cur) => groupBy(cur._fresh, (o) => fd.accounts.get(o.account_id)?.account_category, (k) => labelOf("account_category", k));

// ---------- הדוח המלא ----------

// היום הראשון שיש בו נתונים: הפנייה הראשונה שנפתחה (או ״״ אם אין פניות). הפניות לפני הסינון.
export function firstDataDay(fd) {
  let first = "";
  for (const o of fd.opportunities || []) {
    const d = dayOf(o.created_date);
    if (d && (!first || d < first)) first = d;
  }
  return first;
}

export function buildReport(data, { period, compare = "previous", filters, grain = "auto", today, yearStart = 1 } = {}) {
  const t = today || todayOf();
  const fd = applyFilters(data, filters);
  const cur = computePeriod(fd, period, { today: t });
  const prevP = comparePeriod(period, compare);
  // תקופה שעוד לא נגמרה — משווים לאותו מספר ימים מתחילת התקופה הקודמת.
  const ongoing = period.start <= t && t < period.end && period.unit !== "all";
  const prevCutoff = prevP && ongoing ? addDays(prevP.start, daysBetween(period.start, t)) : null;
  // אין בכלל נתונים בתקופה הקודמת (היא לפני הפנייה הראשונה במערכת) — לא משווים, ואומרים את זה.
  const noPrevData = !!prevP && prevP.end < (fd.firstDay ?? firstDataDay(fd));
  const prev = prevP && !noPrevData ? computePeriod(fd, prevP, { today: t, cutoff: prevCutoff }) : null;

  const metric = (key) => ({
    ...cur[key],
    prev: prev ? prev[key].value : null,
    delta: prev ? delta(key, cur[key].value, prev[key].value) : null,
  });
  const keys = ["held", "planned", "newInquiries", "closeRate", "timeToAssign", "revenue", "rating", "cancelled", "openPayments"];
  const metrics = Object.fromEntries(keys.map((k) => [k, metric(k)]));

  return {
    period,
    label: periodLabel(period, yearStart),
    compare: prevP ? { period: prevP, label: periodLabel(prevP, yearStart), partial: !!prevCutoff, mode: compare, noData: noPrevData } : null,
    ongoing,
    metrics,
    unconfirmed: cur.unconfirmed,
    series: series(fd, period, grain, { today: t, yearStart }),
    lecturers: lecturerRows(fd, period, cur, data.lecturers || []),
    loss: lossBreakdown(cur),
    cancelReasons: cancelBreakdown(cur),
    sources: sourceBreakdown(cur),
    categories: categoryBreakdown(fd, cur),
    summary: summarize({ period, metrics, compareMode: prevP && !noPrevData ? compare : "none", noPrevData, today: t, yearStart, ongoing }),
    opportunities: fd.opportunities,
    accounts: fd.accounts,
    // הנתונים אחרי הסינון — ללשוניות הנושאים (report-metrics).
    fd,
  };
}

// ---------- ניסוח ----------

export function plural(n, one, many) {
  if (n === 1) return one;
  return `${n.toLocaleString("he-IL")} ${many}`;
}

export function formatDays(d) {
  if (d === null || d === undefined) return "—";
  if (d < 1) return "פחות מיום";
  if (Math.abs(d - 1) < 0.05) return "יום אחד";
  if (Math.abs(d - 2) < 0.05) return "יומיים";
  return `${Number.isInteger(d) ? d : d.toFixed(1)} ימים`;
}

export function formatHours(h) {
  if (h === null || h === undefined) return "—";
  if (h < 1) return "פחות משעה";
  if (h < 24) return Math.round(h) === 1 ? "שעה" : Math.round(h) === 2 ? "שעתיים" : `${Math.round(h)} שעות`;
  return formatDays(Math.round((h / 24) * 2) / 2);
}

export const formatMoney = (n) => `₪${Math.round(n || 0).toLocaleString("he-IL")}`;

// ״ב״ לפני מספר — עם מקף עברי (ב־3 ימים), ולפני מילה — צמודה (ביומיים).
const withBet = (s) => (/^\d/.test(s) ? `ב־${s}` : `ב${s}`);

const comparePhrase = (mode) => (mode === "last_year" ? "מאשר באותה תקופה אשתקד" : "מאשר בתקופה הקודמת");

export function summarize({ period, metrics, compareMode, noPrevData = false, today, yearStart, ongoing }) {
  const when = periodPhrase(period, today, yearStart);
  const sentences = [];
  const held = metrics.held;
  let first = held.value === 0 ? `${when} עוד לא התקיימו הרצאות` : `${when} ${held.value === 1 ? "התקיימה הרצאה אחת" : `התקיימו ${held.value.toLocaleString("he-IL")} הרצאות`}`;
  if (held.delta && compareMode !== "none") {
    const d = held.delta.diff;
    const n = Math.abs(d) === 1 ? "אחת" : Math.abs(d).toLocaleString("he-IL");
    first += d === 0 ? ", בדיוק כמו בתקופת ההשוואה" : `, ${n} ${d > 0 ? "יותר" : "פחות"} ${comparePhrase(compareMode)}`;
  }
  if (ongoing && metrics.planned.value > 0) first += `, ועוד ${metrics.planned.value === 1 ? "אחת מתוכננת" : `${metrics.planned.value} מתוכננות`} עד סוף התקופה`;
  sentences.push(`${first}.`);
  if (noPrevData) sentences.push("אין נתונים לתקופה הקודמת להשוואה.");

  const n = metrics.newInquiries.value;
  sentences.push(n === 0 ? "לא נכנסו פניות חדשות." : `${n === 1 ? "נכנסה פנייה חדשה אחת" : `נכנסו ${n.toLocaleString("he-IL")} פניות חדשות`}.`);

  const tta = metrics.timeToAssign;
  if (tta.value !== null) {
    let s = `מפנייה ועד אישור לוקח בממוצע ${formatDays(tta.value)}`;
    if (tta.delta && tta.delta.diff !== 0) s += `, ${tta.delta.diff < 0 ? "מהר" : "לאט"} יותר ${withBet(formatHours(Math.abs(tta.delta.diff) * 24))}`;
    sentences.push(`${s}.`);
  }
  return sentences.join(" ");
}

// ---------- ייצוא ----------

const csvCell = (v) => {
  const s = v === null || v === undefined ? "" : String(v);
  // מניעת נוסחאות באקסל: תא שמתחיל בתו נוסחה נפתח כטקסט.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

// ייצוא של הדוח שפתוח על המסך: הכותרת והתשובה, הטבלה שמאחורי הגרף (שורה לכל עמודה / פס),
// מה שבצד, ובסוף כל הפניות שמאחורי המספרים.
export function viewCsv(report, lecturers, { title, range = "", answer = "", byLabel = "", visual = {}, side = null }) {
  const out = [["דוח", title], ["תקופה", range], ["תשובה", answer], []];
  const ids = new Set();
  if (visual.steps) {
    out.push(["שלב", "כמה"]);
    for (const s of visual.steps) { out.push([s.label, s.value]); (s.ids || []).forEach((i) => ids.add(i)); }
  } else if (visual.groups?.length) {
    const labels = (visual.legend?.length ? visual.legend : visual.groups[0].parts).map((l) => l.label);
    const many = labels.length > 1;
    out.push([byLabel || "", ...labels, ...(many ? ["סה״כ"] : [])]);
    for (const g of visual.groups) {
      const vals = labels.map((l) => g.parts.find((p) => p.label === l)?.value ?? 0);
      out.push([g.label, ...vals, ...(many ? [vals.reduce((t, v) => t + (Number(v) || 0), 0)] : [])]);
      g.parts.forEach((p) => (p.ids || []).forEach((i) => ids.add(i)));
    }
  }
  if (side) {
    const list = side.rows?.length ? side.rows.map((r) => [r.label, r.value ?? ""])
      : side.cancelled?.map((r) => [r.label, r.day, r.lecturer, r.reason])
      || side.missing?.map((r) => [r.label, r.day, r.lecturer, r.reason])
      || side.groups?.flatMap((g) => g.rows.map((r) => [g.label, r.label])) || [];
    if (list.length) out.push([], [side.title || ""], ...list);
    if (side.missing?.length) out.push([], [side.missingTitle || ""], ...side.missing.map((r) => [r.label, r.day, r.lecturer, r.reason]));
    if (side.declined?.length) out.push([], [side.title || ""], ...side.declined.flatMap((L) => L.items.map((it) => [L.name, it.org || it.title, it.day, it.answer, it.reason])));
  }
  const rows = drillRows(report, [...ids], lecturers);
  if (rows.length) out.push([], ["הפניות שמאחורי המספרים"], ["פנייה", "לקוח", "מרצה", "תאריך הרצאה", "נפתחה", "סטטוס", "סכום"], ...rows.map((r) => [r.title, r.org, r.lecturer, r.lectureDay, r.createdDay, r.status, r.amount ?? ""]));
  return "\uFEFF" + out.map((r) => r.map(csvCell).join(",")).join("\r\n");
}

export function statusLabel(o) {
  return o.sales_status === "approved" ? labelOf("operational_status", o.operational_status) : labelOf("sales_status", o.sales_status);
}

export function drillRows(report, ids, lecturers = []) {
  const name = new Map(lecturers.map((l) => [l.id, l.full_name || ""]));
  const set = new Set(ids);
  return report.opportunities
    .filter((o) => set.has(o.id))
    .map((o) => ({
      id: o.id,
      title: o.opportunity_title || o.requested_topic || "",
      org: report.accounts.get(o.account_id)?.account_name || "",
      lecturer: name.get(o.assigned_lecturer_id) || "",
      lectureDay: lectureDayOf(o),
      createdDay: dayOf(o.created_date),
      status: statusLabel(o),
      amount: Number(o.quoted_amount) || null,
    }))
    .sort((a, b) => (b.lectureDay || b.createdDay).localeCompare(a.lectureDay || a.createdDay));
}

export function toCsv(report, lecturers = []) {
  const m = report.metrics;
  const head = [
    ["דוח", `${report.label.title}${report.label.range ? ` (${report.label.range})` : ""}`],
    ["הרצאות שהתקיימו", m.held.value],
    ["הרצאות מתוכננות", m.planned.value],
    ["פניות חדשות", m.newInquiries.value],
    ["שיעור סגירה", m.closeRate.value === null ? "" : `${m.closeRate.value}%`],
    ["ימים בממוצע מפנייה לאישור", m.timeToAssign.value ?? ""],
    ["הכנסות מהרצאות שהתקיימו", Math.round(m.revenue.value)],
    [],
  ];
  const ids = new Set([...m.held.ids, ...m.planned.ids, ...m.newInquiries.ids, ...m.closeRate.ids, ...m.cancelled.ids]);
  const rows = drillRows(report, [...ids], lecturers);
  const table = [["פנייה", "לקוח", "מרצה", "תאריך הרצאה", "נפתחה", "סטטוס", "סכום"], ...rows.map((r) => [r.title, r.org, r.lecturer, r.lectureDay, r.createdDay, r.status, r.amount ?? ""])];
  return "\uFEFF" + [...head, ...table].map((r) => r.map(csvCell).join(",")).join("\r\n");
}
