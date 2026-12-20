// יומן הפעילות — קריאה בלבד, למנהלים בלבד. כל פנייה, או כל המערכת.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { categoryOf, PRICE_FIELDS, SCHEDULE_FIELDS } from "@/lib/activity-category";
import { listOpportunityViews } from "@/lib/views.server";
import { hasPriceDecision } from "@/lib/assign-gate";
import { followupDue, fmtNaive } from "@/lib/customer-activity";

const rows = (r) => (Array.isArray(r) ? r : r?.items || []);
const KIND = { admin: "מנהל", lecturer: "מרצה", system: "אוטומטי", public_form: "טופס האתר", monday: "מאנדיי" };

export const adminListActivity = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({
    opportunityId: z.string().min(1).max(64).optional(),
    kind: z.enum(["admin", "lecturer", "system", "public_form", "monday"]).optional(),
    limit: z.number().int().min(1).max(500).optional(),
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
    const query = { ...scope, ...(data.kind ? { actor_kind: data.kind } : {}) };
    const log = rows(await E.ActivityLog.filter(query, { sort: "-created_date", limit: data.limit || 200 }));
    const ids = (key) => [...new Set(log.map((r) => r[key]).filter(Boolean))];
    const [users, lecturers, opps] = await Promise.all([
      ids("actor_id").length ? E.User.filter({ id: { $in: ids("actor_id") } }).then(rows).catch(() => []) : [],
      ids("lecturer_id").length ? E.Lecturer.filter({ id: { $in: ids("lecturer_id") } }).then(rows) : [],
      ids("opportunity_id").length ? E.Opportunity.filter({ id: { $in: ids("opportunity_id") } }).then(rows) : [],
    ]);
    const userName = new Map(users.map((u) => [u.id, u.full_name || u.email || ""]));
    const lecName = new Map(lecturers.map((l) => [l.id, l.full_name]));
    const oppName = new Map(opps.map((o) => [o.id, o.opportunity_title]));
    return log.map((r) => ({
      id: r.id,
      entity: r.entity,
      action: r.action,
      fields: r.fields || [],
      ...categoryOf({ entity: r.entity, action: r.action, fields: r.fields || [], kind: r.actor_kind }),
      at: r.created_date,
      summary: r.summary,
      changes: r.changes || [],
      kind: r.actor_kind,
      kindLabel: KIND[r.actor_kind] || "",
      // מי ביצע: מנהל — לפי שם המשתמש; מרצה — שם המרצה; אוטומטי — ״המערכת״.
      who: r.actor_kind === "lecturer" ? lecName.get(r.lecturer_id) || "מרצה"
        : r.actor_kind === "admin" ? userName.get(r.actor_id) || "מנהל"
        : r.actor_kind === "public_form" ? "טופס האתר"
        : r.actor_kind === "monday" ? "מאנדיי" : "המערכת",
      opportunityId: r.opportunity_id || null,
      opportunityTitle: oppName.get(r.opportunity_id) || "",
    }));
  });


// ״דורש תשומת לב״: מה שניר צריך לטפל בו עכשיו, מתוך המצב הנוכחי של הפניות ומתוך היומן.
// withdrawn — מרצה משובץ עדכן שאינו יכול. no_price — מרצה זמין, אבל אין מחיר ואי אפשר לשבץ.
// changed_after_assign — מחיר או מועד שהשתנו אחרי השיבוץ (14 הימים האחרונים): לוודא שהמרצה והלקוח מעודכנים.
const RECENT_DAYS = 14;
const ATTENTION_ORDER = { withdrawn: 0, followup_due: 1, no_price: 2, changed_after_assign: 3, feedback_new: 4, feedback_missing: 5 };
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
    const [opps, lecturers, log, feedback] = await Promise.all([
      listOpportunityViews(service),
      E.Lecturer.list().then(rows),
      E.ActivityLog.filter({ entity: "Opportunity", after_assignment: true }, { sort: "-created_date", limit: 200 }).then(rows).catch(() => []),
      E.LectureFeedback.list("-created_date", 500).then(rows).catch(() => []),
    ]);
    const lecName = new Map(lecturers.map((l) => [l.id, l.full_name]));
    const items = [];
    const base = (o) => ({ opportunityId: o.id, title: o.title || o.org || "פנייה", date: o.date, time: o.time });
    for (const o of opps) {
      const due = !CLOSED(o) && followupDue(o.followupAt);
      if (due) {
        items.push({ ...base(o), kind: "followup_due", at: null, due,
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
    // משוב: תשובה חדשה מהלקוח שניר עוד לא ראה, והרצאה שהתקיימה בחודש האחרון בלי שנשלח טופס משוב.
    const feedbackOf = new Map();
    for (const f of feedback) if (!feedbackOf.has(f.opportunity_id)) feedbackOf.set(f.opportunity_id, f);
    const feedbackSince = new Date(Date.now() - FEEDBACK_DAYS * 86400000).toISOString().slice(0, 10);
    for (const o of opps.filter((x) => x.opStatus === "completed")) {
      const f = feedbackOf.get(o.id);
      if (f?.submitted_at && !f.read_at) {
        items.push({ ...base(o), kind: "feedback_new", at: f.submitted_at, text: `התקבל משוב מהלקוח: ${stars(f.rating || 0)}`, note: f.comment || "" });
      } else if (!f && (o.executionDate || o.date || "") >= feedbackSince) {
        items.push({ ...base(o), kind: "feedback_missing", at: null, text: "ההרצאה התקיימה, ועוד לא נשלח ללקוח טופס משוב", note: "" });
      }
    }
    return items.sort((a, b) => ATTENTION_ORDER[a.kind] - ATTENTION_ORDER[b.kind] || String(a.date).localeCompare(String(b.date)));
  });
