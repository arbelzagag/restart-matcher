// תבנית מייל הזימון למרצה המשובץ: קריאה, שמירה ושליחה עם קובץ זימון ליומן.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { Buffer } from "node:buffer";
import { requireUser } from "@/lib/auth-middleware";
import { DEFAULT_EMAIL_SUBJECT, DEFAULT_EMAIL_BODY, assignmentValuesOf, fillTemplate } from "@/lib/assignment-template";
import { buildIcs } from "@/lib/ics.server";
import { clientConfirmationOf } from "@/lib/client-confirmation";
import { saveRecord } from "@/lib/schema/writer.server";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const fail = (msg) => ({ ok: false, errors: { _form: msg } });
const KEY = "assignment_email";

function adminService(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}
const findTemplate = async (service) => rowsOf(await service.entities.MessageTemplate.filter({ key: KEY }, { limit: 1 }))[0] || null;

export const getAssignmentEmailTemplate = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const t = await findTemplate(adminService(context));
    return { subject: t?.subject || DEFAULT_EMAIL_SUBJECT, body: t?.body || DEFAULT_EMAIL_BODY };
  });

const templateSchema = z.object({ subject: z.string().trim().min(1).max(200), body: z.string().trim().min(1).max(4000) });

export const saveAssignmentEmailTemplate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(templateSchema)
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    const t = await findTemplate(service);
    if (t) await service.entities.MessageTemplate.update(t.id, data);
    else await service.entities.MessageTemplate.create({ key: KEY, ...data });
    return { ok: true };
  });

const html = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");

// שליחת הזימון למרצה המשובץ בלבד — הנמען והערכים נלקחים מהרשומות, לא מהדפדפן.
export const sendAssignmentInvite = createServerFn({ method: "POST" })
  .middleware([requireUser])
  // origin — כתובת האפליקציה כפי שניר רואה אותה, לקישור הישיר של המרצה ללוח ההרצאות שלו.
  .validator(templateSchema.extend({ opportunityId: z.string().min(1).max(64), origin: z.string().regex(/^https?:\/\/[^\s/]+$/).max(200).optional() }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    const E = service.entities;
    const opp = await E.Opportunity.get(data.opportunityId).catch(() => null);
    if (!opp?.assigned_lecturer_id) return fail("לא שובץ מרצה להרצאה הזו");
    const [lecturer, account, contact] = await Promise.all([
      E.Lecturer.get(opp.assigned_lecturer_id).catch(() => null),
      opp.account_id ? E.Account.get(opp.account_id).catch(() => null) : null,
      opp.requester_contact_id ? E.Contact.get(opp.requester_contact_id).catch(() => null) : null,
    ]);
    if (!lecturer?.email) return fail("למרצה אין כתובת מייל");
    const { values, date, time } = assignmentValuesOf(opp, lecturer, account, contact, data.origin || "");
    if (!date) return fail("אין מועד להרצאה — אי אפשר ליצור זימון ליומן");

    const subject = fillTemplate(data.subject, values);
    const body = fillTemplate(data.body, values);
    const ics = buildIcs({
      uid: opp.id, date, time,
      title: [values["נושא"], values["ארגון"]].filter(Boolean).join(" · ") || "הרצאה",
      description: body, location: values["מיקום"],
    });
    const res = await service.integrations.Core.SendEmail({
      to: lecturer.email,
      subject,
      body: `<div dir="rtl" style="font-family:Assistant,Arial,sans-serif;font-size:15px;line-height:1.6">${html(body)}</div>`,
      attachments: [{ filename: "invite.ics", content: Buffer.from(ics, "utf-8").toString("base64") }],
      category: "transactional",
    }).catch((e) => ({ success: false, message: e?.message }));
    if (res?.success === false) return fail(res.message || "המייל לא נשלח");
    return { ok: true, to: lecturer.email };
  });

// אישור השיבוץ ללקוח — ניר עורך ושולח במפורש. הנמען נלקח מהרשומות (איש הקשר או הלקוח), לא מהדפדפן.
// אחרי שליחה נרשם תיעוד ״אימייל״ בהיסטוריית הקשר עם הלקוח.
export const sendClientConfirmation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(templateSchema.extend({ opportunityId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    const E = service.entities;
    const opp = await E.Opportunity.get(data.opportunityId).catch(() => null);
    if (!opp?.assigned_lecturer_id) return fail("לא שובץ מרצה להרצאה הזו");
    const [lecturer, account, contact] = await Promise.all([
      E.Lecturer.get(opp.assigned_lecturer_id).catch(() => null),
      opp.account_id ? E.Account.get(opp.account_id).catch(() => null) : null,
      opp.requester_contact_id ? E.Contact.get(opp.requester_contact_id).catch(() => null) : null,
    ]);
    const { to } = clientConfirmationOf(opp, lecturer, account, contact);
    if (!to) return fail("ללקוח אין כתובת מייל — אפשר להוסיף אותה בפרטי הלקוח");
    const res = await service.integrations.Core.SendEmail({
      to,
      subject: data.subject,
      body: `<div dir="rtl" style="font-family:Assistant,Arial,sans-serif;font-size:15px;line-height:1.6">${html(data.body)}</div>`,
      category: "transactional",
    }).catch((e) => ({ success: false, message: e?.message }));
    if (res?.success === false) return fail(res.message || "המייל לא נשלח");
    await saveRecord({
      service, entity: "CustomerActivity", mode: "app", actor: { userId: context.user.id, isAdmin: true },
      data: { opportunity_id: opp.id, activity_type: "email", outcome: "no_change", summary: `נשלח ללקוח אישור שיבוץ (${to}): ${data.subject}`,
        author_id: context.user.id, author_name: context.user.full_name || "" },
    }).catch(() => null);
    return { ok: true, to };
  });
