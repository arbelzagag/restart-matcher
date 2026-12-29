// מאגר ״לחזור אליהם״: פניות שנדחו לתאריך מאוחר (הסטטוס הקיים ״הזדמנות עתידית״). מועד החזרה נשמר כמעקב של הפנייה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { listOpportunityViews } from "@/lib/views.server";
import { changesState } from "@/lib/customer-activity";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

function adminCtx(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  const service = context.getBase44().asServiceRole;
  return { service, actor: { userId: context.user.id, isAdmin: true } };
}

export const listComeBack = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service } = adminCtx(context);
    const opps = rowsOf(await service.entities.Opportunity.filter({ sales_status: "future_opportunity" }, { limit: 300 }));
    if (!opps.length) return [];
    const accountIds = [...new Set(opps.map((o) => o.account_id).filter(Boolean))];
    const [accounts, acts] = await Promise.all([
      accountIds.length ? service.entities.Account.filter({ id: { $in: accountIds } }, { limit: 300 }).then(rowsOf) : [],
      service.entities.CustomerActivity.filter({ opportunity_id: { $in: opps.map((o) => o.id) }, outcome: "come_back_later" }, { sort: "-created_date", limit: 500 }).then(rowsOf),
    ]);
    const org = new Map(accounts.map((a) => [a.id, a.account_name]));
    const why = new Map();
    acts.forEach((a) => { if (!why.has(a.opportunity_id)) why.set(a.opportunity_id, a.summary || ""); });
    return opps.map((o) => ({
      id: o.id,
      name: org.get(o.account_id) || o.requester_name || o.opportunity_title || "פנייה",
      topic: o.opportunity_title || "",
      why: why.get(o.id) || "",
      returnAt: o.next_followup_at || "",
    }));
  });

// החזרה ללוח: חוזרת לשלב הבירור, והמעקב מסתיים.
export const adminReturnToBoard = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { service, actor } = adminCtx(context);
    const opp = await service.entities.Opportunity.get(data.id);
    if (opp.sales_status !== "future_opportunity") return { ok: false, errors: { _form: "הפנייה כבר לא במאגר" } };
    return saveRecord({ service, entity: "Opportunity", id: opp.id, data: { sales_status: "in_review", next_followup_at: null, next_action: null }, actor });
  });

// מעקב לקוחות: כל פנייה פעילה עם מצב הטיפול שלה (לפי העדכון האחרון ששינה אותו), העדכון האחרון והמעקב הבא.
// הלשוניות במסך מסננות לפי המצב; ״לחזור מאוחר יותר״ נשאר ברשימה הנפרדת (listComeBack).
const ACTIVE = new Set(["חדשה", "פרטים אושרו", "ממתין לתשובות", "מרצה נבחר", "אושרה"]);
export const listTreatmentRows = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service } = adminCtx(context);
    const views = (await listOpportunityViews(service, { sales_status: { $nin: ["did_not_happen", "future_opportunity"] } }))
      .filter((v) => ACTIVE.has(v.status));
    if (!views.length) return [];
    const acts = rowsOf(await service.entities.CustomerActivity.filter(
      { opportunity_id: { $in: views.map((v) => v.id) } }, { sort: "-created_date", limit: 3000 },
    ));
    const byOpp = new Map();
    acts.forEach((a) => { if (!byOpp.has(a.opportunity_id)) byOpp.set(a.opportunity_id, []); byOpp.get(a.opportunity_id).push(a); });
    return views.map((v) => {
      const list = byOpp.get(v.id) || [];
      // מצבים ישנים (״אין טיפול פתוח״, ״ללא שינוי״) לא נספרים כמצב.
      const state = list.find((a) => changesState(a) && !["no_open_treatment", "no_change"].includes(a.outcome));
      const last = list.find((a) => a.activity_type !== "internal_note") || null;
      return {
        id: v.id,
        name: v.org || v.title || "פנייה",
        topic: v.requestedTopic || "",
        status: v.status,
        state: state?.outcome || "",
        lastAt: last?.created_date || "",
        lastText: last?.summary || "",
        followupAt: v.followupAt || "",
        date: v.date || "",
      };
    });
  });
