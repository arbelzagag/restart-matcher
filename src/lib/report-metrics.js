// מדדים לדוחות — כל מדד הוא רשימת "אירועים" (הרצאה שהתקיימה, פנייה שנפתחה, מרצה שענה...), לכל אחד יום ומאפיינים.
// מאותה רשימה אפשר לספור, לחלק לפי מאפיין (חודש, מרצה, סוג לקוח, מי ביטל...) ולפתוח את הרשומות שמאחורי כל מספר.
// בונה הדוחות העתידי ישתמש באותם METRICS ו-BREAKDOWNS, בלי לכתוב את החישובים מחדש.
import { labelOf } from "@/lib/enum-labels";
import { boardOf } from "@/lib/board";
import { stageByStatus, stageByNum } from "@/lib/stages";
import { isFreeRecord } from "@/lib/client-paid";
import { defaultLecturerFee, SPLIT_TIERS } from "@/lib/payment-split";
import { ERROR_FIX, REASON_LISTS, reasonLabel, sanitizeReasons } from "@/lib/answer-reasons";
import { firstDataDay, dayOf, lectureDayOf, buckets, autoGrain, inRange, isHeld, isCancelled, isLost } from "@/lib/reports";

// ---------- יומן הפעילות ----------

// שורת שינוי ביומן נכתבת כך: ״תווית: ⁨לפני⁩ ← ⁨אחרי⁩״ (ראו schema/activity-log.server.js).
// התוויות כאן חייבות להתאים ל-FIELD_LABELS שם.
const LOG_LABEL = { answer: "תשובת המרצה", alt: "מועד חלופי", confirmed: "מועד מאושר", date: "תאריך", time: "שעה", clientPay: "תשלום לקוח" };
const EMPTY = "ריק";
const ANSWER = { available: labelOf("availability_request_status", "available"), unavailable: labelOf("availability_request_status", "unavailable") };

export function parseChange(text) {
  const m = /^(.+?): \u2068?([\s\S]*?)\u2069? ← \u2068?([\s\S]*?)\u2069?$/.exec(String(text || ""));
  return m ? { label: m[1], before: m[2], after: m[3] } : null;
}
const changesOf = (log) => (log.changes || []).map(parseChange).filter(Boolean);

// מרצה שאמר ״יכול״ ואחר כך שינה ל״לא יכול״ (גם אחרי שיבוץ) — בין אם עדכן בעצמו ובין אם ניר רשם בשמו.
// פעם אחת לכל בקשה: מהיומן (מ־19/12), ומבקשות שסוג התשובה שלהן ״חזר/ה בו״ (נשמר מ־28/12).
export function withdrawalEvents(fd) {
  const out = new Map();
  for (const l of fd.logs) {
    if (l.entity !== "AvailabilityCheck") continue;
    if (!changesOf(l).some((c) => c.label === LOG_LABEL.answer && c.before === ANSWER.available && c.after === ANSWER.unavailable)) continue;
    const id = l.record_id || l.id;
    if (!out.has(id)) out.set(id, { key: id, oppId: l.opportunity_id, lecturerId: l.lecturer_id, day: dayOf(l.created_date) });
  }
  for (const c of fd.checks) {
    if (c.answer_kind === "withdrew" && !out.has(c.id)) out.set(c.id, { key: c.id, oppId: c.opportunity_id, lecturerId: c.lecturer_id, day: dayOf(c.responded_at || c.updated_date || c.sent_at) });
  }
  return [...out.values()];
}

// מרצה שהציע מועד אחר. פעם אחת לכל בקשה: מהיומן, ומבקשות שיש בהן מועד חלופי עכשיו.
export function altProposalEvents(fd) {
  const out = new Map();
  for (const l of fd.logs) {
    if (l.entity !== "AvailabilityCheck" || out.has(l.record_id)) continue;
    if (changesOf(l).some((c) => c.label === LOG_LABEL.alt && c.before === EMPTY && c.after !== EMPTY)) {
      out.set(l.record_id, { key: l.record_id, oppId: l.opportunity_id, lecturerId: l.lecturer_id, day: dayOf(l.created_date) });
    }
  }
  for (const c of fd.checks) {
    if (c.alt_datetime && !out.has(c.id)) out.set(c.id, { key: c.id, oppId: c.opportunity_id, lecturerId: c.lecturer_id, day: dayOf(c.responded_at || c.sent_at || c.created_date) });
  }
  return [...out.values()];
}

// שינוי אמיתי של מועד ההרצאה: תאריך, שעה או מועד מאושר שהיה להם ערך והוחלף (קביעה ראשונה לא נספרת).
export function dateChangeEvents(fd) {
  const DATE_LABELS = new Set([LOG_LABEL.confirmed, LOG_LABEL.date, LOG_LABEL.time]);
  return fd.logs
    .filter((l) => l.entity === "Opportunity")
    .filter((l) => changesOf(l).some((c) => DATE_LABELS.has(c.label) && c.before !== EMPTY && c.before !== c.after))
    // ״תיקון טעות״ אינו שינוי מועד.
    .filter((l) => l.date_change_reason !== ERROR_FIX)
    .map((l) => ({ key: l.id, oppId: l.opportunity_id, day: dayOf(l.created_date), afterAssignment: l.after_assignment === true, actor: l.actor_kind || "", reason: l.date_change_reason || "" }));
}

// הפנייה הושלמה: ״הלקוח שילם״ או ״סיום טיפול״. היום — מהיומן (מ-19/12); בלי שורה ביומן — יום העדכון האחרון.
export function closedPaidEvents(fd) {
  const PAID = labelOf("payment_status", "paid");
  const byOpp = new Map();
  for (const l of fd.logs) {
    if (l.entity !== "Opportunity") continue;
    if (!changesOf(l).some((c) => c.label === LOG_LABEL.clientPay && c.after === PAID)) continue;
    const day = dayOf(l.created_date);
    if (!byOpp.has(l.opportunity_id) || byOpp.get(l.opportunity_id) < day) byOpp.set(l.opportunity_id, day);
  }
  return fd.opportunities
    .filter(isClosedRecord)
    .map((o) => ({ ...oppEvent(o, byOpp.get(o.id) || dayOf(o.updated_date)), amount: isFreeRecord(o) ? 0 : Number(o.quoted_amount) || 0, dayEstimated: !byOpp.has(o.id) }));
}

// התגמול למרצה: מה שניר קבע להרצאה, או לפי מפתח התשלומים.
export const lecturerFeeOf = (o, tiers = SPLIT_TIERS) => {
  if (o.lecturer_fee !== null && o.lecturer_fee !== undefined && o.lecturer_fee !== "") return Number(o.lecturer_fee) || 0;
  if (isFreeRecord(o)) return 0;
  return defaultLecturerFee(o.quoted_amount, tiers) || 0;
};

// ---------- המדדים ----------

const isClosedRecord = (o) => o.sales_status === "approved" && o.operational_status === "completed" && o.client_payment_status === "paid";
const oppEvent = (o, day) => ({ key: o.id, oppId: o.id, lecturerId: o.assigned_lecturer_id || "", day });
const sentChecks = (fd) => fd.checks.filter((c) => c.delivery_status && c.delivery_status !== "draft");
// סוג התשובה: השמור (מ-28/12/2026), ובבקשות ישנות — לפי מצב הבקשה עכשיו.
export function answerKindOfCheck(c) {
  if (c.answer_kind) return c.answer_kind;
  if (c.availability_request_status === "available") return c.proposed_datetime ? "available" : "interested";
  if (c.availability_request_status === "unavailable") return c.alt_datetime ? "alt_proposed" : "unavailable";
  return "";
}
const checkEvent = (c) => ({
  key: c.id, oppId: c.opportunity_id, lecturerId: c.lecturer_id, day: dayOf(c.sent_at || c.created_date),
  answer: c.availability_request_status, answerKind: answerKindOfCheck(c), kindInferred: !c.answer_kind, declineReason: c.decline_reason || "",
});

const OPEN_OPS = ["assigned", "availability_received", "coordinating", "awaiting_assignment", "not_started"];
const isPlanned = (o) => o.sales_status === "approved" && OPEN_OPS.includes(o.operational_status) && !!lectureDayOf(o);

export const METRICS = {
  held: { label: "הרצאות שהתקיימו", group: "lectures", events: (fd) => fd.opportunities.filter(isHeld).map((o) => oppEvent(o, lectureDayOf(o))) },
  cancelled: { label: "בוטלו או לא התקיימו", group: "lectures", events: (fd) => fd.opportunities.filter(isCancelled).map((o) => oppEvent(o, lectureDayOf(o))) },
  // הרצאות שאושרו ועוד לא סומנו ״התקיימה״ / ״בוטלה״ — גם בלי מרצה משובץ (אז הן בשורת ״בלי מרצה״).
  scheduled: { label: "אושרו ועוד לא סומנו", group: "lectures", events: (fd) => fd.opportunities.filter(isPlanned).map((o) => oppEvent(o, lectureDayOf(o))) },
  dateChanges: { label: "שינויי מועד", group: "lectures", since: "2026-12-19", events: dateChangeEvents },
  newInquiries: { label: "פניות שנכנסו", group: "inquiries", events: (fd) => fd.opportunities.map((o) => oppEvent(o, dayOf(o.created_date))) },
  // מהפניות שנפתחו בתקופה — אלה שנסגרו (כמו המשפך בכרטיס ״כמה פניות נסגרו, ומתוך כמה״). נספר ביום הפנייה.
  closedOfNew: { label: "מהן נסגרו", group: "inquiries", events: (fd) => fd.opportunities.filter((o) => o.sales_status === "approved").map((o) => oppEvent(o, dayOf(o.created_date))) },
  closed: { label: "פניות שנסגרו (אושרו)", group: "inquiries", events: (fd) => fd.opportunities.filter((o) => o.sales_status === "approved" && o.approved_at).map((o) => oppEvent(o, dayOf(o.approved_at))) },
  // כמה ימים עברו מהפנייה ועד שהלקוח אישר — לכל פנייה שאושרה, ביום האישור.
  daysToApprove: { label: "ימים מפנייה לאישור", group: "inquiries", agg: "avg", events: (fd) => fd.opportunities
    .filter((o) => o.sales_status === "approved" && o.approved_at && o.created_date)
    .map((o) => ({ ...oppEvent(o, dayOf(o.approved_at)), amount: Math.max(0, (Date.parse(o.approved_at) - Date.parse(o.created_date)) / 86400e3) })) },
  lost: { label: "פניות שלא יצאו לפועל", group: "inquiries", events: (fd) => fd.opportunities.filter(isLost).map((o) => oppEvent(o, dayOf(o.updated_date))) },
  asked: { label: "בקשות זמינות שנשלחו", group: "lecturers", events: (fd) => sentChecks(fd).map(checkEvent) },
  available: { label: "סימנו שיכולים", group: "lecturers", events: (fd) => sentChecks(fd).filter((c) => c.availability_request_status === "available").map(checkEvent) },
  unavailable: { label: "סימנו שלא יכולים", group: "lecturers", events: (fd) => sentChecks(fd).filter((c) => c.availability_request_status === "unavailable").map(checkEvent) },
  // ״לא יכלו״ = תשובות מסוג ״לא יכול/ה״ או ״חזר/ה בו/ה״ (בלי הצעת מועד אחר), ביום התשובה — אותה ספירה כמו ״איך ענו המרצים״.
  declined: { label: "לא יכלו (בלי מועד אחר)", group: "lecturers", events: (fd, ctx) => eventsOf(ctx, "answers").filter((e) => ["unavailable", "withdrew"].includes(e.answerKind)) },
  // כל תשובה שהמרצה נתן — גם בבקשה שבוטלה אחר כך או בשיבוץ ישיר. היום = יום התשובה.
  answers: { label: "תשובות של מרצים", group: "lecturers", events: (fd) => fd.checks.filter((c) => answerKindOfCheck(c)).map((c) => ({ ...checkEvent(c), day: dayOf(c.responded_at || c.sent_at || c.created_date) })) },
  noReply: { label: "עוד לא ענו", group: "lecturers", events: (fd) => sentChecks(fd).filter((c) => c.availability_request_status === "pending").map(checkEvent) },
  altProposed: { label: "הציעו מועד אחר", group: "lecturers", events: altProposalEvents },
  withdrawals: { label: "חזרו בהם", group: "lecturers", since: "2026-12-19", events: withdrawalEvents },
  // כסף ומשוב
  revenue: { label: "הכנסות מהרצאות שהתקיימו", group: "money", events: (fd) => fd.opportunities.filter((o) => isHeld(o) && !isFreeRecord(o) && Number(o.quoted_amount) > 0).map((o) => ({ ...oppEvent(o, lectureDayOf(o)), amount: Number(o.quoted_amount) })) },
  closedPaid: { label: "הושלמו (שולמו / סיום טיפול)", group: "money", events: closedPaidEvents },
  lecturerDue: { label: "מגיע למרצים", group: "money", events: (fd, ctx) => fd.opportunities.filter((o) => isHeld(o) && o.assigned_lecturer_id).map((o) => ({ ...oppEvent(o, lectureDayOf(o)), amount: lecturerFeeOf(o, ctx.tiers), feeEstimated: o.lecturer_fee === null || o.lecturer_fee === undefined || o.lecturer_fee === "", status: o.lecturer_payment_status || "pending" })).filter((e) => e.amount > 0) },
  lecturerPaid: { label: "שולם למרצים", group: "money", events: (fd, ctx) => eventsOf(ctx, "lecturerDue").filter((e) => e.status === "paid") },
  lecturerOpen: { label: "עוד לא שולם למרצים", group: "money", events: (fd, ctx) => eventsOf(ctx, "lecturerDue").filter((e) => !["paid", "not_required"].includes(e.status)) },
  // משתתפים בהרצאות שהתקיימו: המספר שניר ממלא בסימון ״התקיימה״; אם חסר — מטופס המשוב.
  attendees: { label: "משתתפים", group: "money", events: (fd) => {
    const fromForm = new Map(fd.feedback.filter((f) => Number(f.attendees_count) > 0).map((f) => [f.opportunity_id, Number(f.attendees_count)]));
    return fd.opportunities.filter(isHeld).map((o) => {
      const n = Number(o.actual_attendees) > 0 ? Number(o.actual_attendees) : fromForm.get(o.id) || 0;
      return { ...oppEvent(o, lectureDayOf(o)), amount: n, hasAttendees: n > 0 };
    });
  } },
  feedbackSent: { label: "משובים שנשלחו", group: "money", events: (fd) => fd.feedback.filter((f) => f.sent_at || f.submitted_at).map((f) => ({ key: `${f.opportunity_id}:${f.sent_at || f.submitted_at}`, oppId: f.opportunity_id, day: dayOf(f.sent_at || f.submitted_at) })) },
  feedbackFilled: { label: "משובים שמולאו", group: "money", events: (fd) => fd.feedback.filter((f) => f.submitted_at).map((f) => ({ key: `${f.opportunity_id}:${f.submitted_at}`, oppId: f.opportunity_id, day: dayOf(f.submitted_at), amount: Number(f.attendees_count) || 0, hasAttendees: Number(f.attendees_count) > 0 })) },
  // דוחות נוספים
  openNow: { label: "פניות פתוחות (עדיין בטיפול)", group: "inquiries", events: (fd) => fd.opportunities.filter((o) => boardOf(o).boardState === "open").map((o) => ({ ...oppEvent(o, dayOf(o.created_date)), stage: boardOf(o).stage })) },
  unpaid: { label: "לקוחות שעוד לא שילמו", group: "money", events: (fd) => fd.opportunities.filter((o) => isHeld(o) && !isFreeRecord(o) && !["paid", "not_required"].includes(o.client_payment_status)).map((o) => ({ ...oppEvent(o, lectureDayOf(o)), amount: Number(o.quoted_amount) || 0 })) },
  rating: { label: "דירוג ממוצע במשוב", group: "money", agg: "avg", events: (fd, ctx) => fd.feedback.filter((f) => f.submitted_at && Number(f.rating) > 0).map((f) => ({ key: `${f.opportunity_id}:${f.submitted_at}`, oppId: f.opportunity_id, lecturerId: ctx.oppById.get(f.opportunity_id)?.assigned_lecturer_id || "", day: dayOf(f.submitted_at), amount: Number(f.rating) })) },
  responseHours: { label: "זמן תגובה של מרצים (שעות)", group: "lecturers", agg: "avg", events: (fd) => sentChecks(fd).filter((c) => c.responded_at && c.sent_at && c.answered_by !== "admin").map((c) => ({ ...checkEvent(c), day: dayOf(c.responded_at), amount: Math.max(0, (Date.parse(c.responded_at) - Date.parse(c.sent_at)) / 3600e3) })) },
  // תפעול
  lecturersJoined: { label: "מרצים שהצטרפו", group: "ops", events: (fd) => (fd.lecturers || []).map((l) => ({ key: l.id, lecturerId: l.id, day: dayOf(l.created_date), stage: l.lecturer_stage || "" })) },
  consentsSigned: { label: "מרצים שחתמו על המדיניות", group: "ops", events: (fd) => [...new Map((fd.consents || []).filter((c) => c.accepted_at).map((c) => [c.lecturer_id, { key: c.lecturer_id, lecturerId: c.lecturer_id, day: dayOf(c.accepted_at) }])).values()] },
  actions: { label: "פעולות במערכת", group: "ops", since: "2026-12-19", events: (fd) => fd.logs.map((l) => ({ key: l.id, oppId: l.opportunity_id, lecturerId: l.lecturer_id || "", day: dayOf(l.created_date), actor: l.actor_kind || "" })) },
};

// ---------- חלוקות ----------

const oppOf = (ctx, ev) => ctx.oppById.get(ev.oppId) || {};
const ACTOR = { admin: "ניר / מנהל", lecturer: "המרצה", system: "המערכת", public_form: "טופס האתר", monday: "Monday" };
const ANSWER_LABEL = { available: "יכולים", unavailable: "לא יכולים", pending: "עוד לא ענו", cancelled: "הבקשה בוטלה" };

export const BREAKDOWNS = {
  lecturer: { label: "מרצה", empty: "בלי מרצה", key: (ev) => ev.lecturerId || "", name: (k, ctx) => ctx.lecturerName.get(k) || "מרצה שנמחק" },
  category: { label: "סוג לקוח", key: (ev, ctx) => ctx.accounts.get(oppOf(ctx, ev).account_id)?.account_category || "", name: (k) => labelOf("account_category", k) || k },
  source: { label: "מקור הפנייה", key: (ev, ctx) => oppOf(ctx, ev).lead_source || "", name: (k) => labelOf("lead_source", k) || k },
  format: { label: "פורמט", key: (ev, ctx) => oppOf(ctx, ev).lecture_format || "", name: (k) => labelOf("lecture_format", k) || k },
  payType: { label: "בתשלום / ללא חיוב", key: (ev, ctx) => (isFreeRecord(oppOf(ctx, ev)) ? "free" : "paid"), name: (k) => (k === "free" ? "התנדבות / ללא חיוב" : "בתשלום") },
  cancelReason: { label: "מי ביטל", key: (ev, ctx) => oppOf(ctx, ev).not_held_reason || "", name: (k) => labelOf("not_held_reason", k) || k },
  // למה בוטלה: בביטול דרך התיעוד נשמרת סיבת הסגירה; ב״לא התקיימה״ — מה שנבחר (הלקוח ביטל / המרצה ביטל / אחר).
  cancelWhy: { label: "סיבת הביטול", key: (ev, ctx) => { const o = oppOf(ctx, ev); return o.loss_reason || o.not_held_reason || ""; }, name: (k) => labelOf("loss_reason", k) || labelOf("not_held_reason", k) || k },
  lossReason: { label: "סיבת אובדן", key: (ev, ctx) => oppOf(ctx, ev).loss_reason || "", name: (k) => labelOf("loss_reason", k) || k },
  answer: { label: "תשובת המרצה", key: (ev) => ev.answer || "", name: (k) => ANSWER_LABEL[k] || k },
  afterAssignment: { label: "לפני / אחרי שיבוץ", key: (ev) => (ev.afterAssignment ? "after" : "before"), name: (k) => (k === "after" ? "אחרי ששובץ מרצה" : "לפני השיבוץ") },
  stage: { label: "שלב במאגר", key: (ev) => ev.stage || "", name: (k) => labelOf("lecturer_stage", k) || k },
  actor: { label: "מי שינה", key: (ev) => ev.actor || "", name: (k) => ACTOR[k] || k },
  declineReason: { label: "למה לא יכלו", key: (ev) => ev.declineReason || "", name: (k, ctx) => reasonLabel(ctx.reasons.decline_reasons, k) },
  dateReason: { label: "מי ביקש לשנות", key: (ev) => ev.reason || "", name: (k, ctx) => reasonLabel(ctx.reasons.date_change_reasons, k) },
  returning: { label: "לקוח חדש / חוזר", key: (ev, ctx) => (ev.oppId ? (ctx.returning.has(ev.oppId) ? "returning" : "new") : ""), name: (k) => (k === "returning" ? "לקוח חוזר" : "לקוח חדש") },
  oppStage: { label: "שלב הפנייה", key: (ev, ctx) => { const st = ev.stage || boardOf(oppOf(ctx, ev)).stage; return st ? String(stageByStatus(st).num) : ""; }, name: (k) => stageByNum(Number(k)).label },
  // תשובה בלי answered_by (מלפני שהשדה נשמר) — כמו בלוח: המרצה עצמו.
  // תשובה בלי answered_by (מלפני שהשדה נשמר) — ״לא ידוע״, לא מנחשים.
  answeredBy: { label: "מי תיעד את התשובה", empty: "לא ידוע", key: (ev, ctx) => ({ admin: "admin", lecturer: "lecturer" })[ctx.checkById.get(ev.key)?.answered_by] || "", name: (k) => (k === "admin" ? "ניר (בשם המרצה או בשיבוץ ישיר)" : "המרצה עצמו") },
  answerKind: { label: "סוג התשובה", key: (ev) => ev.answerKind || "", name: (k) => labelOf("answer_kind", k) || k },
};

// ---------- חישוב ----------

function returningOpps(opps) {
  const firstByAccount = new Map();
  for (const o of opps) {
    const d = o.created_date || "";
    if (o.account_id && (!firstByAccount.has(o.account_id) || d < firstByAccount.get(o.account_id).d)) firstByAccount.set(o.account_id, { id: o.id, d });
  }
  return new Set(opps.filter((o) => o.account_id && firstByAccount.get(o.account_id)?.id !== o.id).map((o) => o.id));
}

export function metricContext(fd, lecturers = [], { tiers = SPLIT_TIERS, reasons = {} } = {}) {
  return {
    tiers,
    reasons: Object.fromEntries(Object.keys(REASON_LISTS).map((k) => [k, reasons[k] || sanitizeReasons(k)])),
    fd,
    oppById: new Map(fd.opportunities.map((o) => [o.id, o])),
    checkById: new Map(fd.checks.map((c) => [c.id, c])),
    // פנייה של לקוח שכבר פנה קודם (פנייה מוקדמת יותר של אותו לקוח).
    returning: returningOpps(fd.opportunities),
    accounts: fd.accounts,
    lecturerName: new Map(lecturers.map((l) => [l.id, l.full_name || ""])),
    firstDay: fd.firstDay ?? firstDataDay(fd),
    cache: new Map(),
  };
}

// מאיזה יום יש נתונים למדד: הפנייה הראשונה במערכת, או היום שבו התחלנו לשמור את המדד (since).
export function dataStart(ctx, id) {
  const since = METRICS[id]?.since || "";
  return since > ctx.firstDay ? since : ctx.firstDay;
}

// לתקופה הזו אין בכלל נתונים למדד (כל התקופה לפני שהתחלנו לאסוף).
export const noDataIn = (ctx, id, period) => !!period && period.end < dataStart(ctx, id);

const eventsOf = (ctx, id) => {
  if (!ctx.cache.has(id)) ctx.cache.set(id, METRICS[id].events(ctx.fd, ctx).filter((e) => e.day));
  return ctx.cache.get(id);
};

const idsOf = (events) => [...new Set(events.map((e) => e.oppId).filter(Boolean))];

// כמה אירועים בתקופה, ואם ביקשו — מחולקים לפי מאפיין (מהגדול לקטן; ״לא צוין״ בסוף).
export function measure(ctx, id, period, { breakdown } = {}) {
  const events = eventsOf(ctx, id).filter((e) => inRange(e.day, period));
  const res = { id, label: METRICS[id].label, value: events.length, sum: events.reduce((t, e) => t + (Number(e.amount) || 0), 0), ids: idsOf(events), events };
  if (breakdown) {
    const b = BREAKDOWNS[breakdown];
    const groups = new Map();
    for (const e of events) {
      const k = b.key(e, ctx);
      (groups.get(k) || groups.set(k, []).get(k)).push(e);
    }
    res.groups = [...groups.entries()]
      .map(([k, evs]) => ({ key: k, label: k ? b.name(k, ctx) : b.empty || "לא צוין", value: evs.length, sum: evs.reduce((t, e) => t + (Number(e.amount) || 0), 0), ids: idsOf(evs), events: evs }))
      .sort((a, b2) => (a.key === "") - (b2.key === "") || b2.value - a.value);
  }
  return res;
}

// כמה מדדים לאורך זמן, לגרף. כל עמודה: ערך לכל מדד והרשומות שמאחוריו.
export function measureSeries(ctx, ids, period, grain = "auto", yearStart = 1) {
  // ״מאז ומעולם״ — מתחילים מהאירוע הראשון שיש, לא משנת 2000.
  if (period.unit === "all") {
    const first = ids.flatMap((id) => eventsOf(ctx, id).map((e) => e.day)).sort()[0];
    period = { ...period, start: first && first > period.start ? first : period.end };
  }
  const g = grain === "auto" || !grain ? autoGrain(period) : grain;
  return buckets(period, g, yearStart).map((b) => ({
    ...b,
    values: Object.fromEntries(ids.map((id) => {
      const evs = eventsOf(ctx, id).filter((e) => inRange(e.day, b));
      return [id, { value: evs.length, sum: evs.reduce((t, e) => t + (Number(e.amount) || 0), 0), ids: idsOf(evs), events: evs }];
    })),
  }));
}

// טבלת מרצים: מכל המדדים של המרצים, שורה לכל מרצה ושורת סיכום.
export function lecturerAnswerTable(ctx, period) {
  const cols = ["asked", "available", "unavailable", "noReply", "altProposed", "withdrawals", "held"];
  const rows = new Map();
  for (const id of cols) {
    for (const e of measure(ctx, id, period).events) {
      if (!e.lecturerId) continue;
      const r = rows.get(e.lecturerId) || rows.set(e.lecturerId, { id: e.lecturerId, name: ctx.lecturerName.get(e.lecturerId) || "מרצה שנמחק", ...Object.fromEntries(cols.map((c) => [c, { value: 0, ids: [] }])) }).get(e.lecturerId);
      r[id].value += 1;
      if (e.oppId && !r[id].ids.includes(e.oppId)) r[id].ids.push(e.oppId);
    }
  }
  const list = [...rows.values()].sort((a, b) => b.asked.value - a.asked.value || b.held.value - a.held.value || a.name.localeCompare(b.name, "he"));
  const total = { id: "total", name: "סה״כ", ...Object.fromEntries(cols.map((c) => [c, { value: list.reduce((s, r) => s + r[c].value, 0), ids: [...new Set(list.flatMap((r) => r[c].ids))] }])) };
  return { cols, rows: list, total };
}

export const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : null);


// ---------- הערות על הדוח: איפה המספר משוער, ואיפה הנתונים מתחילים מאוחר ----------
// מוצגות על הדוח עצמו, כדי שאף מספר לא ייראה מדויק יותר ממה שהוא.
const SINCE_TEXT = { "2026-12-19": "19/12/2026" };
const REASONS_FROM = "2026-12-28";
const ddmmyyyy = (d) => d.split("-").reverse().join("/");

export function reportNotes(ctx, metricIds, period, bys = []) {
  const notes = [];
  const ids = [...new Set(metricIds.filter((id) => METRICS[id]))];
  const evs = (id) => eventsOf(ctx, id).filter((e) => inRange(e.day, period));
  const logBased = ids.filter((id) => METRICS[id].since && period.start < METRICS[id].since);
  if (logBased.length) {
    const since = METRICS[logBased[0]].since;
    notes.push(`${logBased.map((id) => `״${METRICS[id].label}״`).join(", ")}: הנתונים מתחילים ב־${SINCE_TEXT[since] || ddmmyyyy(since)} (מאז שיש יומן פעילות). לפני כן אין נתונים.`);
  }
  const fee = ids.find((id) => ["lecturerDue", "lecturerPaid", "lecturerOpen"].includes(id));
  if (fee) {
    const all = evs("lecturerDue");
    const est = all.filter((e) => e.feeEstimated).length;
    if (est) notes.push(`״מגיע למרצים״: ב־${est} מתוך ${all.length} הרצאות ניר לא קבע סכום למרצה, והסכום מחושב לפי מפתח התשלומים (הערכה).`);
  }
  if (ids.includes("closedPaid")) {
    const all = evs("closedPaid");
    const est = all.filter((e) => e.dayEstimated).length;
    if (est) notes.push(`״הושלמו״: ב־${est} מתוך ${all.length} פניות יום ההשלמה משוער (יום העדכון האחרון), כי לפני 19/12/2026 לא נשמר מתי הלקוח שילם.`);
  }
  const kindIds = ids.filter((id) => ["answers", "declined"].includes(id));
  if (kindIds.length || bys.includes("answerKind")) {
    const all = evs(kindIds[0] || "answers");
    const inferred = all.filter((e) => e.kindInferred).length;
    if (inferred) notes.push(`סוג התשובה נשמר מ־${ddmmyyyy(REASONS_FROM)}. ב־${inferred} מתוך ${all.length} תשובות ישנות הוא נקבע לפי המצב הנוכחי של הבקשה.`);
  }
  if (bys.includes("answeredBy")) {
    const all = evs(ids.find((id) => METRICS[id].group === "lecturers") || "answers");
    const unknown = all.filter((e) => !BREAKDOWNS.answeredBy.key(e, ctx)).length;
    if (unknown) notes.push(`${unknown} תשובות הן מלפני שהמערכת שמרה מי ענה, ולכן מסומנות ״לא ידוע״.`);
  }
  if ((bys.includes("declineReason") || bys.includes("dateReason")) && period.start < REASONS_FROM) {
    notes.push(`הסיבות נשמרות מ־${ddmmyyyy(REASONS_FROM)}. לפני כן הן מופיעות כ״לא צוין״.`);
  }
  return notes;
}

// מה נפתח בלחיצה על פס, כשאין מאחוריו רק פניות:
// מרצים שהצטרפו — המרצים עצמם; תשובות מרצים — לפי מרצה, והפניות מתחתיו.
export const drillOf = (metric, x) => {
  if (metric === "lecturersJoined" && x?.events?.length) return { kind: "people", events: x.events };
  if (METRICS[metric]?.group === "lecturers" && x?.events?.some((e) => e.lecturerId)) return { kind: "answers", events: x.events };
  return undefined;
};
