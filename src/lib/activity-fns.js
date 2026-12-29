// תיעוד הקשר עם הלקוח: כל פעילות נשמרת כרשומה חדשה. תיקון אפשרי לתוכן, לסוג ולמצב (לא לסגירה או דחייה).
// מעקב יחיד לפנייה — בשדות הקיימים next_followup_at / next_action. מעקב פעיל אינו מוחלף בלי אישור מפורש.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { nowIL } from "@/lib/il-time";
import { toDate } from "@/lib/treatment-history";
import { isSystemNote } from "@/lib/system-notes";
import { LOSS_REASONS } from "@/lib/close-reasons";

// מי ערך תיעוד ומתי — נרשם ביומן הפנייה (InquiryLog), בלי שדה חדש בנתונים.
// הטקסט מזהה את התיעוד לפי מועד היצירה שלו: ״נערך תיעוד מ-24/12/2026 12:17״.
const EDIT_PREFIX = "נערך תיעוד מ-";
const stampOf = (created) => {
  const s = nowIL(toDate(created));
  return `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)} ${s.slice(11, 16)}`;
};

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const idSchema = z.string().min(1).max(64);

function adminCtx(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  const service = context.getBase44().asServiceRole;
  const actor = { userId: context.user.id, isAdmin: true };
  const save = (entity, id, data) => saveRecord({ service, entity, id, data, actor });
  return { service, save };
}

export const listInquiryActivities = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: idSchema }))
  .handler(async ({ data, context }) => {
    const { service } = adminCtx(context);
    const [opp, rows, logs] = await Promise.all([
      service.entities.Opportunity.get(data.id),
      service.entities.CustomerActivity.filter({ opportunity_id: data.id }, { sort: "-created_date", limit: 200 }),
      service.entities.InquiryLog.filter({ opportunity_id: data.id, kind: "field" }, { sort: "-event_at", limit: 300 }).then(rowsOf).catch(() => []),
    ]);
    // העריכה האחרונה של כל תיעוד (היומן ממוין מהחדש לישן).
    const edits = new Map();
    for (const l of logs) {
      const t = String(l.text || "");
      if (t.startsWith(EDIT_PREFIX) && !edits.has(t)) edits.set(t, { by: l.actor_name || "", at: l.event_at, mine: l.actor_id === context.user.id });
    }
    return {
      // הודעות מערכת ישנות (ביטול שיבוץ, החלפת מרצה) — ביומן הפעילות, לא כאן.
      activities: rowsOf(rows).filter((a) => !isSystemNote(a)).map((a) => ({
        edited: edits.get(`${EDIT_PREFIX}${stampOf(a.created_date)}`) || null,
        id: a.id,
        activity_type: a.activity_type,
        outcome: a.outcome,
        summary: a.summary || "",
        author_name: a.author_name || "",
        // נכתב על ידי המשתמש המחובר — השם לא מוצג (רק בריחוף).
        mine: !a.author_id || a.author_id === context.user.id,
        created_date: a.created_date,
        updated_date: a.updated_date || a.created_date,
        followup_at: a.followup_at || null,
        followup_action: a.followup_action || "",
      })),
      followup: opp.next_followup_at ? { at: opp.next_followup_at, action: opp.next_action || "" } : null,
    };
  });

// פעילות אחרונה בכרטיס הלקוח: התיעוד מכל הפניות שלו, מהחדש לישן. קריאה בלבד — מתעדים מתוך הפנייה.
export const listAccountActivities = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ accountId: idSchema }))
  .handler(async ({ data, context }) => {
    const { service } = adminCtx(context);
    const opps = rowsOf(await service.entities.Opportunity.filter({ account_id: data.accountId }, { limit: 500 }));
    if (!opps.length) return { activities: [] };
    const numbers = new Map(opps.map((o) => [o.id, o.inquiry_number]));
    const rows = rowsOf(await service.entities.CustomerActivity.filter({ opportunity_id: { $in: [...numbers.keys()] } }, { sort: "-created_date", limit: 100 }));
    return {
      activities: rows.filter((a) => !isSystemNote(a)).map((a) => ({
        id: a.id, opportunityId: a.opportunity_id, number: numbers.get(a.opportunity_id) || null,
        activity_type: a.activity_type, summary: String(a.summary || "").replaceAll("**", ""), author_name: a.author_name || "", created_date: a.created_date,
      })),
    };
  });

// כל חמשת המצבים — בכל ששת השלבים (החלטת המשתמש 24/12). מה שקורה אחרי הבחירה תלוי בשלב:
// 1–5: ״לא רלוונטי״ סוגר כמו ביטול הפנייה; ״לחזור מאוחר יותר״ מוציא ל״לחזור אליהם״ (הבקשות למרצים מוקפאות עם הודעה).
// 6 (ההרצאה הסתיימה): שניהם נרשמים בלבד; ״לחזור מאוחר יותר״ קובע תזכורת לחזור ללקוח.
const endedOf = (opp) => ["completed", "not_held"].includes(opp.operational_status);

// בדיקה לפני השמירה: { ok:false, … } כשאי אפשר, אחרת null.
function outcomeBlock(opp, outcome, type, followupAt, replace, reason) {
  const comeBack = outcome === "come_back_later" && type !== "internal_note";
  const notRelevant = outcome === "not_relevant" && type !== "internal_note";
  const ended = endedOf(opp);
  const closed = opp.sales_status === "did_not_happen" || opp.operational_status === "cancelled";
  if ((comeBack || notRelevant) && closed) return { ok: false, errors: { outcome: "הפנייה כבר סגורה" } };
  // ״לא רלוונטי״ סוגר את הפנייה — והסיבה האמיתית חייבת להישמר.
  if (notRelevant && !ended && !reason) return { ok: false, errors: { reason: "יש לבחור למה הפנייה נסגרת" } };
  // מרצה משובץ: דחייה משחררת אותו, וזה נעשה בחלון ״ביטול השיבוץ״ — שם נכתבת ההודעה אליו.
  if (comeBack && !ended && opp.operational_status === "assigned" && opp.assigned_lecturer_id) {
    return { ok: false, errors: { outcome: "יש מרצה משובץ. כדי לדחות, קודם בטלו את השיבוץ (⋯ ליד המרצה), ואז תעדו ״לחזור מאוחר יותר״" } };
  }
  // דחייה בלי מועד חזרה — הפנייה הייתה יוצאת מהלוח בלי שום תזכורת, ונשכחת.
  if (comeBack && !followupAt) return { ok: false, errors: { outcome: "יש לבחור מתי לחזור ללקוח (תזכורת)" } };
  if (followupAt && opp.next_followup_at && !replace && !(comeBack && !ended)) {
    return { ok: false, conflict: { at: opp.next_followup_at, action: opp.next_action || "" } };
  }
  return null;
}

// אחרי שהתיעוד נשמר: סגירה, דחייה או תזכורת — לפי המצב והשלב.
async function applyOutcome(save, opp, outcome, type, followupAt, action, reason) {
  const comeBack = outcome === "come_back_later" && type !== "internal_note";
  const notRelevant = outcome === "not_relevant" && type !== "internal_note";
  const ended = endedOf(opp);
  if (notRelevant && !ended) {
    // נסגרת כמו ״ביטול הפנייה״ (עם הסיבה שנבחרה). אחרי שליחה למרצים — ההרצאה מבוטלת, והמרצים מקבלים את הודעות הביטול הרגילות.
    const patch = opp.sales_status === "approved"
      ? { operational_status: "cancelled", loss_reason: reason, next_followup_at: null, next_action: null }
      : { sales_status: "did_not_happen", operational_status: "not_started", loss_reason: reason, next_followup_at: null, next_action: null };
    const c = await save("Opportunity", opp.id, patch);
    return c.ok ? { ok: true } : { ok: false, saved: true, errors: { _form: c.errors?._form || "התיעוד נשמר, אך הפנייה לא נסגרה" } };
  }
  if (comeBack && !ended) {
    // ״הזדמנות עתידית״ יוצאת מהלוח; מועד החזרה נשמר כמעקב ומופיע במאגר ״לחזור אליהם״.
    // אחרי שליחה למרצים (שלבים 3–4) השלב התפעולי חוזר להתחלה; הבקשות מוקפאות ונפתחות שוב כשהפנייה חוזרת לשליחה.
    const c = await save("Opportunity", opp.id, { sales_status: "future_opportunity", ...(opp.operational_status && opp.operational_status !== "not_started" ? { operational_status: "not_started" } : {}), next_followup_at: followupAt, next_action: action || null });
    return c.ok ? { ok: true } : { ok: false, saved: true, errors: { _form: "התיעוד נשמר, אך הפנייה לא נדחתה" } };
  }
  if (followupAt) {
    const f = await save("Opportunity", opp.id, { next_followup_at: followupAt, next_action: action });
    if (!f.ok) return { ok: false, saved: true, errors: { _form: "התיעוד נשמר, אך המעקב לא נשמר" } };
  }
  return { ok: true };
}

export const adminLogActivity = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: idSchema,
    activity_type: z.enum(["phone", "whatsapp", "email", "internal_note"]),
    outcome: z.enum(["no_answer", "in_progress", "awaiting_client", "no_open_treatment", "no_change", "come_back_later", "not_relevant"]),
    summary: z.string().trim().min(1).max(4000),
    followup: z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
      action: z.string().trim().min(1).max(300),
    }).optional(),
    replaceFollowup: z.boolean().optional(),
    // חובה כש״לא רלוונטי״ סוגר את הפנייה (outcomeBlock).
    loss_reason: z.enum(LOSS_REASONS).optional(),
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const opp = await service.entities.Opportunity.get(data.id);
    const followupAt = data.followup ? `${data.followup.date}T${data.followup.time}:00` : null;
    const block = outcomeBlock(opp, data.outcome, data.activity_type, followupAt, data.replaceFollowup, data.loss_reason);
    if (block) return block;
    const res = await save("CustomerActivity", undefined, {
      opportunity_id: opp.id,
      activity_type: data.activity_type,
      outcome: data.activity_type === "internal_note" ? "no_change" : data.outcome,
      summary: data.summary,
      author_id: context.user.id,
      author_name: context.user.full_name || context.user.email || "",
      followup_at: followupAt,
      followup_action: data.followup?.action || null,
    });
    if (!res.ok) return res;
    return applyOutcome(save, opp, data.outcome, data.activity_type, followupAt, data.followup?.action, data.loss_reason);
  });

// תיקון תיעוד שנשמר: התוכן, סוג הפעילות והמצב. סגירה או דחייה אינן משתנות כאן, כי הן הוציאו את הפנייה מהלוח.
const CLOSING = ["come_back_later", "not_relevant"];
export const adminEditActivity = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    activityId: idSchema,
    activity_type: z.enum(["phone", "whatsapp", "email", "internal_note"]),
    outcome: z.enum(["no_answer", "in_progress", "awaiting_client", "no_open_treatment", "no_change", "come_back_later", "not_relevant"]),
    summary: z.string().trim().min(1).max(4000),
    // מעבר ל״לחזור מאוחר יותר״ בעריכה — חובה מועד חזרה.
    followup: z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/) }).optional(),
    replaceFollowup: z.boolean().optional(),
    // חובה כש״לא רלוונטי״ סוגר את הפנייה (outcomeBlock).
    loss_reason: z.enum(LOSS_REASONS).optional(),
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const a = await service.entities.CustomerActivity.get(data.activityId);
    const wasClosing = CLOSING.includes(a.outcome) && a.activity_type !== "internal_note";
    if (wasClosing && (data.outcome !== a.outcome || data.activity_type === "internal_note")) {
      return { ok: false, errors: { outcome: "הפנייה נסגרה או נדחתה בתיעוד הזה. כדי להחזיר אותה — ״החזרת הפנייה״ או ״החזרה ללוח״" } };
    }
    // מעבר בעריכה ל״לא רלוונטי״ / ״לחזור מאוחר יותר״ — אותן בדיקות ואותה השפעה כמו בתיעוד חדש.
    const toClosing = !wasClosing && CLOSING.includes(data.outcome) && data.activity_type !== "internal_note";
    const opp = toClosing ? await service.entities.Opportunity.get(a.opportunity_id) : null;
    const followupAt = data.followup ? `${data.followup.date}T${data.followup.time}:00` : null;
    if (toClosing) {
      const block = outcomeBlock(opp, data.outcome, data.activity_type, followupAt, data.replaceFollowup, data.loss_reason);
      if (block) return block;
    }
    const res = await save("CustomerActivity", a.id, {
      activity_type: data.activity_type,
      outcome: data.activity_type === "internal_note" ? "no_change" : data.outcome,
      summary: data.summary,
      ...(toClosing && followupAt ? { followup_at: followupAt, followup_action: data.summary.slice(0, 300) } : {}),
    });
    if (!res.ok) return res;
    if (toClosing) {
      const applied = await applyOutcome(save, opp, data.outcome, data.activity_type, followupAt, data.summary.slice(0, 300), data.loss_reason);
      if (!applied.ok) return applied;
    }
    try {
      await service.entities.InquiryLog.create({
        opportunity_id: a.opportunity_id, kind: "field", text: `${EDIT_PREFIX}${stampOf(a.created_date)}`,
        actor_id: context.user.id, actor_name: context.user.full_name || context.user.email || "", event_at: nowIL(),
      });
    } catch (e) {
      console.error("activity edit log failed", e?.message);
    }
    return { ok: true };
  });

// תזכורת על תיעוד קיים (הפעמון שבמעבר עכבר): המעקב היחיד של הפנייה, ותיאורו — תוכן התיעוד.
// מעקב פעיל אחר אינו מוחלף בלי אישור מפורש (replace).
export const adminSetActivityFollowup = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    activityId: idSchema,
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    replace: z.boolean().optional(),
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const a = await service.entities.CustomerActivity.get(data.activityId);
    const opp = await service.entities.Opportunity.get(a.opportunity_id);
    if (["did_not_happen", "future_opportunity"].includes(opp.sales_status) || ["cancelled", "not_held"].includes(opp.operational_status)) {
      return { ok: false, errors: { _form: "על פנייה סגורה או דחויה לא קובעים תזכורת מכאן" } };
    }
    if (opp.next_followup_at && !data.replace) return { ok: false, conflict: { at: opp.next_followup_at, action: opp.next_action || "" } };
    const at = `${data.date}T${data.time}:00`;
    const action = String(a.summary || "תזכורת").slice(0, 300);
    const f = await save("Opportunity", opp.id, { next_followup_at: at, next_action: action });
    if (!f.ok) return f;
    await save("CustomerActivity", a.id, { followup_at: at, followup_action: action });
    return { ok: true };
  });

// הסרת התזכורת מתיעוד. אם זו התזכורת הפעילה של הפנייה — גם היא יורדת (לא תקפוץ בפעמון).
// פנייה דחויה (״לחזור אליהם״) חייבת מועד חזרה — את התזכורת שלה משנים, לא מוחקים.
export const adminClearActivityFollowup = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ activityId: idSchema }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const a = await service.entities.CustomerActivity.get(data.activityId);
    if (!a?.followup_at) return { ok: true };
    const opp = await service.entities.Opportunity.get(a.opportunity_id);
    const active = opp.next_followup_at && String(opp.next_followup_at).slice(0, 16) === String(a.followup_at).slice(0, 16);
    if (active && opp.sales_status === "future_opportunity") {
      return { ok: false, errors: { _form: "לפנייה דחויה חייב להיות מועד חזרה. אפשר לקבוע מועד אחר בפעמון" } };
    }
    const r = await save("CustomerActivity", a.id, { followup_at: null, followup_action: null });
    if (!r.ok) return r;
    if (active) {
      const f = await save("Opportunity", opp.id, { next_followup_at: null, next_action: null });
      if (!f.ok) return f;
    }
    return { ok: true };
  });

// סיום המעקב הפעיל — התיעוד שבו נקבע נשאר בהיסטוריה.
export const adminClearFollowup = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: idSchema }))
  .handler(async ({ data, context }) => {
    const { save } = adminCtx(context);
    const res = await save("Opportunity", data.id, { next_followup_at: null, next_action: null });
    return res.ok ? { ok: true } : res;
  });