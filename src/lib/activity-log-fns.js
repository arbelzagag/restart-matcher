// יומן הפעילות — קריאה בלבד, למנהלים בלבד. כל פנייה, או כל המערכת.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { categoryOf, tagOf, PRICE_FIELDS, SCHEDULE_FIELDS, BANK_FIELDS, LECTURER_CONTACT_FIELDS } from "@/lib/activity-category";
import { listOpportunityViews } from "@/lib/views.server";
import { hasPriceDecision } from "@/lib/assign-gate";
import { feedbackGist } from "@/lib/feedback-questions";
import { followupDue, fmtNaive } from "@/lib/customer-activity";

const rows = (r) => (Array.isArray(r) ? r : r?.items || []);
const KIND = { admin: "מנהל", lecturer: "מרצה", system: "אוטומטי", public_form: "טופס האתר", monday: "מאנדיי" };

// תיאור קצר של שגיאה מ-Base44 (סטטוס והודעה בלבד, בלי כותרות הבקשה) — כדי שתקלה תיראה ולא תיבלע.
const errText = (e) => [e?.status || e?.response?.status, e?.response?.data?.message || e?.response?.data?.detail || e?.message]
  .filter(Boolean).join(" ").slice(0, 200);

// שליפת שורות היומן. אם הצורה הרגילה נכשלת, מנסים צורה פשוטה יותר: בלי טווח תאריכים בשאילתה (מסננים כאן) ועם פחות שורות.
async function loadLog(E, query, limit, { since, before } = {}) {
  const range = { ...(since ? { $gte: since } : {}), ...(before ? { $lt: before } : {}) };
  const full = Object.keys(range).length ? { ...query, created_date: range } : query;
  try {
    return rows(await E.ActivityLog.filter(full, { sort: "-created_date", limit }));
  } catch (first) {
    console.error("[activity-log] list failed, trying a simpler query:", errText(first));
    try {
      // 200 האחרונות, ואת הטווח מסננים כאן (כך ש״טעני עוד״ עובד גם בצורה הזו, עד 200 אחורה).
      const list = rows(await E.ActivityLog.filter(query, "-created_date", 200));
      return list.filter((r) => (!since || (r.created_date || "") >= since) && (!before || (r.created_date || "") < before)).slice(0, limit);
    } catch (second) {
      throw new Error(`טעינת היומן נכשלה: ${errText(second) || errText(first)}`);
    }
  }
}

export const adminListActivity = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({
    opportunityId: z.string().min(1).max(64).optional(),
    kind: z.enum(["admin", "lecturer", "system", "public_form", "monday"]).optional(),
    limit: z.number().int().min(1).max(500).optional(),
    // רק מה שקרה ב-X הימים האחרונים (למונים לפי תקופה).
    days: z.number().int().min(1).max(90).optional(),
    // ״טעני עוד״: רק מה שקרה לפני הפעולה הישנה ביותר שכבר מוצגת.
    before: z.string().max(40).optional(),
  }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const E = context.getBase44().asServiceRole.entities;
    // יומן של פנייה: גם שינויים בפרטי הלקוח ואיש הקשר שלה, שנשמרים ברשומות נפרדות.
    let scope = {};
    if (data.opportunityId) {
      const [opp] = rows(await E.Opportunity.filter({ id: data.opportunityId }, { limit: 1 }));
      const related = [opp?.account_id, opp?.requester_contact_id].filter(Boolean);
      scope = related.length
        ? { $or: [{ opportunity_id: data.opportunityId }, { record_id: { $in: related } }] }
        : { opportunity_id: data.opportunityId };
    }
    const since = data.days ? new Date(Date.now() - data.days * 86400000).toISOString() : null;
    const query = { ...scope, ...(data.kind ? { actor_kind: data.kind } : {}) };
    const log = await loadLog(E, query, data.limit || 200, { since, before: data.before });
    const ids = (key) => [...new Set(log.map((r) => r[key]).filter(Boolean))];
    const [users, lecturers, opps] = await Promise.all([
      ids("actor_id").length ? E.User.filter({ id: { $in: ids("actor_id") } }).then(rows).catch(() => []) : [],
      // השמות הם תוספת: אם השליפה שלהם נכשלת (למשל עומס זמני ב-Base44), היומן עדיין נטען, רק בלי שמות.
      ids("lecturer_id").length ? E.Lecturer.filter({ id: { $in: ids("lecturer_id") } }).then(rows).catch(() => []) : [],
      ids("opportunity_id").length ? E.Opportunity.filter({ id: { $in: ids("opportunity_id") } }).then(rows).catch(() => []) : [],
    ]);
    const userName = new Map(users.map((u) => [u.id, u.full_name || u.email || ""]));
    const lecName = new Map(lecturers.map((l) => [l.id, l.full_name]));
    const oppName = new Map(opps.map((o) => [o.id, o.opportunity_title]));
    return log.map((r) => {
      const fields = r.fields || [];
      const cat = categoryOf({ entity: r.entity, action: r.action, fields, kind: r.actor_kind });
      return {
        id: r.id,
        entity: r.entity,
        action: r.action,
        fields,
        ...cat,
        tag: tagOf({ ...cat, kind: r.actor_kind, summary: r.summary || "", fields }),
        at: r.created_date,
        summary: r.summary || "",
        changes: Array.isArray(r.changes) ? r.changes : [],
        kind: r.actor_kind,
        kindLabel: KIND[r.actor_kind] || "",
        // מי ביצע: מנהל — לפי שם המשתמש; מרצה — שם המרצה; אוטומטי — ״המערכת״.
        who: r.actor_kind === "lecturer" ? lecName.get(r.lecturer_id) || "מרצה"
          : r.actor_kind === "admin" ? userName.get(r.actor_id) || "מנהל"
          : r.actor_kind === "public_form" ? "טופס האתר"
          : r.actor_kind === "monday" ? "מאנדיי" : "המערכת",
        opportunityId: r.opportunity_id || null,
        opportunityTitle: oppName.get(r.opportunity_id) || "",
        lecturerId: r.lecturer_id || null,
        lecturerName: lecName.get(r.lecturer_id) || "",
      };
    });
  });


// ״דורש תשומת לב״: מה שניר צריך לטפל בו עכשיו, מתוך המצב הנוכחי של הפניות ומתוך היומן.
// withdrawn — מרצה משובץ עדכן שאינו יכול. no_price — מרצה זמין, אבל אין מחיר ואי אפשר לשבץ.
// changed_after_assign — מחיר או מועד שהשתנו אחרי השיבוץ (14 הימים האחרונים): לוודא שהמרצה והלקוח מעודכנים.
const RECENT_DAYS = 14;
// lecturer_details — מרצה שינה/תה בעצמו/ה טלפון, אימייל, שם או פרטי בנק (7 הימים האחרונים): לעדכן אצלנו ובתשלומים.
const ATTENTION_ORDER = { withdrawn: 0, followup_due: 1, no_price: 2, changed_after_assign: 3, lecturer_details: 4, feedback_new: 5, feedback_missing: 6 };
// דחיפות, כדי שניר יראה במבט אחד מה קודם: urgent — היום, לפני הכל; today — לטפל היום; later — כשיש זמן.
const URGENCY = { withdrawn: "urgent", changed_after_assign: "today", no_price: "today", lecturer_details: "today", feedback_new: "later", feedback_missing: "later" };
// מעקב שעבר לפני יותר משבוע כבר לא ״דחוף״ — הוא נשכח, ועובר ל״כשיש זמן״ בקבוצה משלו, כדי שלא יקבור את מה שבאמת דחוף.
const STALE_DAYS = 7;
const urgencyOf = (it) => (it.kind === "followup_due" ? (it.stale ? "later" : it.due === "overdue" ? "urgent" : "today") : URGENCY[it.kind] || "today");
const URGENCY_ORDER = { urgent: 0, today: 1, later: 2 };
const PROFILE_DAYS = 7;
const FEEDBACK_DAYS = 30;
const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);
// פנייה שנסגרה (לא יצאה לפועל / בוטלה / התקיימה) כבר לא דורשת מעקב.
const CLOSED = (o) => ["did_not_happen", "future_opportunity"].includes(o.salesStatus) || ["cancelled", "not_held", "completed"].includes(o.opStatus);

export const adminAttention = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const service = context.getBase44().asServiceRole;
    const E = service.entities;
    const since = new Date(Date.now() - RECENT_DAYS * 86400000).toISOString();
    const profileSince = new Date(Date.now() - PROFILE_DAYS * 86400000).toISOString();
    const [opps, lecturers, log, feedback, profileLog] = await Promise.all([
      listOpportunityViews(service),
      E.Lecturer.list().then(rows),
      E.ActivityLog.filter({ entity: "Opportunity", after_assignment: true }, { sort: "-created_date", limit: 200 }).then(rows).catch(() => []),
      E.LectureFeedback.list("-created_date", 500).then(rows).catch(() => []),
      E.ActivityLog.filter({ entity: "Lecturer", actor_kind: "lecturer", created_date: { $gte: profileSince } }, { sort: "-created_date", limit: 200 }).then(rows).catch(() => []),
    ]);
    const lecName = new Map(lecturers.map((l) => [l.id, l.full_name]));
    const items = [];
    const base = (o) => ({ opportunityId: o.id, title: o.title || o.org || "פנייה", date: o.date, time: o.time });
    for (const o of opps) {
      const due = !CLOSED(o) && followupDue(o.followupAt);
      if (due) {
        const stale = due === "overdue" && String(o.followupAt).slice(0, 10) < new Date(Date.now() - STALE_DAYS * 86400000).toISOString().slice(0, 10);
        items.push({ ...base(o), kind: "followup_due", at: null, due, stale,
          text: `${due === "overdue" ? "מעקב מול הלקוח באיחור" : "מעקב מול הלקוח להיום"}: ${o.followupAction || "לחזור ללקוח"}`,
          note: `נקבע ל־${fmtNaive(o.followupAt)}` });
      }
      if (o.assignmentAtRisk) {
        items.push({ ...base(o), kind: "withdrawn", at: null,
          text: `${lecName.get(o.lecturer) || "המרצה המשובץ/ת"} עדכן/ה שאינו/ה יכול/ה להגיע`, note: o.riskNote || "" });
      } else if (o.salesStatus === "approved" && o.opStatus === "availability_received" && !hasPriceDecision(o)) {
        items.push({ ...base(o), kind: "no_price", at: null, text: "מרצה אישר/ה זמינות, אבל עוד לא סוכם מחיר. בלי מחיר אי אפשר לשבץ", note: "" });
      }
    }
    const assigned = new Map(opps.filter((o) => o.opStatus === "assigned" && o.lecturer).map((o) => [o.id, o]));
    const seen = new Set();
    for (const r of log) {
      const o = assigned.get(r.opportunity_id);
      const fields = r.fields || [];
      const price = fields.some((f) => PRICE_FIELDS.includes(f));
      const schedule = fields.some((f) => SCHEDULE_FIELDS.includes(f));
      if (!o || (!price && !schedule) || (r.created_date || "") < since || seen.has(o.id)) continue;
      seen.add(o.id);
      const what = price && schedule ? "המחיר והמועד" : price ? "המחיר" : "המועד או המקום";
      items.push({ ...base(o), kind: "changed_after_assign", at: r.created_date,
        text: `${what} השתנו אחרי שיבוץ ${lecName.get(o.lecturer) || "המרצה"}. לוודא שהמרצה והלקוח מעודכנים`, note: (r.changes || []).join(" · ") });
    }
    // מרצה שעדכן/ה בעצמו/ה פרטי קשר או בנק: שורה אחת לכל מרצה, עם כל מה שהשתנה בשבוע האחרון.
    const byLecturer = new Map();
    for (const r of profileLog) {
      const important = (r.fields || []).filter((f) => BANK_FIELDS.includes(f) || LECTURER_CONTACT_FIELDS.includes(f));
      if (!important.length || !r.lecturer_id) continue;
      const cur = byLecturer.get(r.lecturer_id) || { at: r.created_date, bank: false, contact: false, changes: [] };
      cur.bank ||= important.some((f) => BANK_FIELDS.includes(f));
      cur.contact ||= important.some((f) => LECTURER_CONTACT_FIELDS.includes(f));
      for (const c of r.changes || []) if (!cur.changes.includes(c)) cur.changes.push(c);
      byLecturer.set(r.lecturer_id, cur);
    }
    for (const [lecturerId, c] of byLecturer) {
      const what = c.bank && c.contact ? "פרטי קשר ופרטי בנק" : c.bank ? "פרטי בנק" : "פרטי קשר";
      items.push({ lecturerId, title: lecName.get(lecturerId) || "מרצה", date: null, time: null, kind: "lecturer_details", at: c.at,
        text: `עדכן/ה בפרופיל ${what}. לוודא שהפרטים מעודכנים אצלנו${c.bank ? " ובתשלומים" : ""}`, note: c.changes.join(" · ") });
    }
    // משוב: תשובה חדשה מהלקוח שניר עוד לא ראה, והרצאה שהתקיימה בחודש האחרון בלי שנשלח טופס משוב.
    const feedbackOf = new Map();
    for (const f of feedback) if (!feedbackOf.has(f.opportunity_id)) feedbackOf.set(f.opportunity_id, f);
    const feedbackSince = new Date(Date.now() - FEEDBACK_DAYS * 86400000).toISOString().slice(0, 10);
    for (const o of opps.filter((x) => x.opStatus === "completed")) {
      const f = feedbackOf.get(o.id);
      if (f?.submitted_at && !f.read_at) {
        items.push({ ...base(o), kind: "feedback_new", at: f.submitted_at, text: `התקבל משוב מהלקוח: ${stars(f.rating || 0)}`, note: feedbackGist(f) });
      } else if (!f && (o.executionDate || o.date || "") >= feedbackSince) {
        items.push({ ...base(o), kind: "feedback_missing", at: null, text: "ההרצאה התקיימה, ועוד לא נשלח ללקוח טופס משוב", note: "" });
      }
    }
    return items
      .map((it) => ({ ...it, urgency: urgencyOf(it) }))
      .sort((a, b) => URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency] || ATTENTION_ORDER[a.kind] - ATTENTION_ORDER[b.kind] || String(a.date).localeCompare(String(b.date)));
  });
