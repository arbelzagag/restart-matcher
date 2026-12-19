// יומן הפעילות — קריאה בלבד, למנהלים בלבד. כל פנייה, או כל המערכת.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const rows = (r) => (Array.isArray(r) ? r : r?.items || []);
const KIND = { admin: "מנהל", lecturer: "מרצה", system: "אוטומטי", public_form: "טופס האתר" };

export const adminListActivity = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({
    opportunityId: z.string().min(1).max(64).optional(),
    kind: z.enum(["admin", "lecturer", "system", "public_form"]).optional(),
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
      at: r.created_date,
      summary: r.summary,
      changes: r.changes || [],
      kind: r.actor_kind,
      kindLabel: KIND[r.actor_kind] || "",
      // מי ביצע: מנהל — לפי שם המשתמש; מרצה — שם המרצה; אוטומטי — ״המערכת״.
      who: r.actor_kind === "lecturer" ? lecName.get(r.lecturer_id) || "מרצה"
        : r.actor_kind === "admin" ? userName.get(r.actor_id) || "מנהל"
        : r.actor_kind === "public_form" ? "טופס האתר" : "המערכת",
      opportunityId: r.opportunity_id || null,
      opportunityTitle: oppName.get(r.opportunity_id) || "",
    }));
  });
