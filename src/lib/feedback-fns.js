// טופס משוב ללקוח אחרי הרצאה שהתקיימה: ניר שולח קישור אישי, הלקוח מדרג (1–5) וכותב הערה, וניר רואה את התשובה.
// הקישור הציבורי מבוסס על מזהה אקראי (token) — בלי התחברות, ובלי לחשוף פרטי קשר או נתונים אחרים.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const fail = (msg) => ({ ok: false, errors: { _form: msg } });
const idSchema = z.string().min(1).max(64);
const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{20,80}$/);
const originSchema = z.string().regex(/^https?:\/\/[^\s/]+$/).max(200);

export const feedbackLink = (origin, token) => `${origin}/feedback/${token}`;
const newToken = () => `${crypto.randomUUID().replace(/-/g, "")}${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`;

function adminService(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

// מצב המשוב לניר: לא נשלח · נשלח וממתין · התקבל (עם הדירוג וההערה).
export const feedbackView = (f) => (f ? {
  id: f.id, token: f.token, channel: f.send_channel || "", sentAt: f.sent_at || null,
  rating: f.rating ?? null, comment: f.comment || "", submittedAt: f.submitted_at || null, readAt: f.read_at || null,
} : null);

export async function latestFeedback(service, opportunityId) {
  return rowsOf(await service.entities.LectureFeedback.filter({ opportunity_id: opportunityId }, { sort: "-created_date", limit: 1 }))[0] || null;
}

export const adminGetFeedback = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ opportunityId: idSchema }))
  .handler(async ({ data, context }) => feedbackView(await latestFeedback(adminService(context), data.opportunityId)));

const fmtDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");

// יצירת בקשת משוב (או שימוש בבקשה פתוחה קיימת — בלי כפילות) ושליחה במייל, או החזרת הקישור לוואטסאפ.
export const adminSendFeedbackRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ opportunityId: idSchema, channel: z.enum(["email", "whatsapp"]), origin: originSchema }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    const E = service.entities;
    const opp = await E.Opportunity.get(data.opportunityId).catch(() => null);
    if (!opp) return fail("הפנייה לא נמצאה");
    if (opp.operational_status !== "completed") return fail("אפשר לשלוח משוב רק אחרי שההרצאה התקיימה");
    const [lecturer, account, contact] = await Promise.all([
      opp.assigned_lecturer_id ? E.Lecturer.get(opp.assigned_lecturer_id).catch(() => null) : null,
      opp.account_id ? E.Account.get(opp.account_id).catch(() => null) : null,
      opp.requester_contact_id ? E.Contact.get(opp.requester_contact_id).catch(() => null) : null,
    ]);
    const email = contact?.email || account?.email || "";
    const phone = contact?.phone || account?.phone || "";
    if (data.channel === "email" && !email) return fail("ללקוח אין כתובת מייל");
    if (data.channel === "whatsapp" && !phone) return fail("ללקוח אין מספר טלפון");

    let f = await latestFeedback(service, opp.id);
    if (f?.submitted_at) return fail("הלקוח כבר מילא את המשוב להרצאה הזו");
    const now = new Date().toISOString();
    const snapshot = {
      contact_id: contact?.id, lecture_title: opp.requested_topic || "", lecture_date: (opp.confirmed_datetime || opp.requested_date || "").slice(0, 10) || undefined,
      lecturer_name: lecturer?.full_name || "", org_name: account?.account_name || "", contact_name: contact?.full_name || "",
      contact_email: email, contact_phone: phone, send_channel: data.channel, sent_at: now,
    };
    f = f ? await E.LectureFeedback.update(f.id, snapshot) : await E.LectureFeedback.create({ opportunity_id: opp.id, token: newToken(), ...snapshot });
    const link = feedbackLink(data.origin, f.token);
    const greet = contact?.full_name ? `שלום ${contact.full_name},` : "שלום,";
    const text = [
      greet,
      `תודה שבחרתם ב-RESTART${snapshot.lecturer_name ? ` ובהרצאה של ${snapshot.lecturer_name}` : ""}${snapshot.lecture_date ? ` (${fmtDate(snapshot.lecture_date)})` : ""}.`,
      "נשמח לשמוע איך היה — זה לוקח פחות מדקה:",
      link,
    ].join("\n");

    if (data.channel === "email") {
      const res = await service.integrations.Core.SendEmail({
        to: email, subject: "איך הייתה ההרצאה? נשמח למשוב קצר",
        body: `<div dir="rtl" style="font-family:Assistant,Arial,sans-serif;font-size:15px;line-height:1.6">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>")}</div>`,
        category: "transactional",
      }).catch((e) => ({ success: false, message: e?.message }));
      if (res?.success === false) return fail(res.message || "המייל לא נשלח");
    }
    await saveRecord({
      service, entity: "CustomerActivity", mode: "app", actor: { userId: context.user.id, isAdmin: true },
      data: { opportunity_id: opp.id, activity_type: data.channel === "email" ? "email" : "whatsapp", outcome: "no_change",
        summary: data.channel === "email" ? `נשלח ללקוח טופס משוב (${email})` : "נפתחה הודעת וואטסאפ ללקוח עם טופס משוב",
        author_id: context.user.id, author_name: context.user.full_name || "" },
    }).catch(() => null);
    return { ok: true, feedback: feedbackView(f), link, text, phone };
  });

export const adminMarkFeedbackRead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: idSchema }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    const f = await service.entities.LectureFeedback.get(data.id).catch(() => null);
    if (!f?.submitted_at) return fail("אין משוב לסמן");
    if (!f.read_at) await service.entities.LectureFeedback.update(f.id, { read_at: new Date().toISOString() });
    return { ok: true };
  });

// ציבורי — רק מה שהלקוח צריך לראות בטופס.
async function byToken(service, token) {
  return rowsOf(await service.entities.LectureFeedback.filter({ token }, { limit: 1 }))[0] || null;
}

export const getPublicFeedback = createServerFn({ method: "GET" })
  .validator(z.object({ token: tokenSchema }))
  .handler(async ({ data, context }) => {
    const f = await byToken(context.getBase44().asServiceRole, data.token);
    if (!f) return { found: false };
    return {
      found: true, submitted: !!f.submitted_at,
      lectureTitle: f.lecture_title || "", lectureDate: f.lecture_date || "", lecturerName: f.lecturer_name || "",
      orgName: f.org_name || "", contactName: f.contact_name || "",
    };
  });

export const submitPublicFeedback = createServerFn({ method: "POST" })
  .validator(z.object({ token: tokenSchema, rating: z.number().int().min(1).max(5), comment: z.string().trim().max(2000).optional() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const f = await byToken(service, data.token);
    if (!f) return fail("הקישור לא תקין");
    if (f.submitted_at) return fail("המשוב כבר נשלח, תודה!");
    await service.entities.LectureFeedback.update(f.id, { rating: data.rating, comment: data.comment || "", submitted_at: new Date().toISOString() });
    return { ok: true };
  });
